import { db } from './db'

export interface KickChannelInfo {
  isLive: boolean
  title: string | null
  viewers: number | null
  avatar: string | null
}

/**
 * Fetches the channel metadata and live status from Kick's API.
 * Uses a browser-like User-Agent to decrease the likelihood of Cloudflare blocks.
 */
export async function fetchKickChannel(slug: string): Promise<KickChannelInfo | null> {
  const url = `https://corsproxy.io/?url=${encodeURIComponent(`https://kick.com/api/v2/channels/${slug}`)}`
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 6000) // 6 seconds timeout

  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Origin': 'http://localhost:3000',
        'Referer': 'http://localhost:3000/',
      },
    })

    if (!res.ok) {
      console.warn(`Kick API returned status ${res.status} for slug "${slug}" via corsproxy`)
      return null
    }

    const data = await res.json()
    const live = data?.livestream
    
    // Extract avatar using various fallback fields
    const rawAvatar =
      data?.user?.profile_pic ??
      data?.user?.profile_pic_url ??
      data?.profile_pic ??
      null

    const avatar =
      typeof rawAvatar === 'string' && rawAvatar.length > 0
        ? rawAvatar.startsWith('http')
          ? rawAvatar
          : `https://kick.com${rawAvatar.startsWith('/') ? '' : '/'}${rawAvatar}`
        : null

    return {
      isLive: Boolean(live?.is_live),
      title: live?.session_title ?? null,
      viewers: typeof live?.viewer_count === 'number' ? live.viewer_count : null,
      avatar,
    }
  } catch (error: any) {
    if (error?.name === 'AbortError') {
      console.error(`Kick API fetch timed out for slug "${slug}"`)
    } else {
      console.error(`Error fetching Kick channel for "${slug}":`, error?.message ?? error)
    }
    return null
  } finally {
    clearTimeout(timeoutId)
  }
}

/**
 * Retrieves all enabled streamers from the database, refreshing status for any
 * streamers whose cache is stale (older than 45 seconds).
 */
export async function getStreamersWithLiveStatus() {
  const streamers = await db.streamer.findMany({
    where: { enabled: true },
    orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
  })

  const now = new Date()
  const CACHE_TTL_MS = 45 * 1000 // 45 seconds cache TTL

  // Process all streamers. If stale, fetch from Kick API.
  const updatedStreamers = await Promise.all(
    streamers.map(async (s) => {
      const lastChecked = s.liveCheckedAt ? new Date(s.liveCheckedAt).getTime() : 0
      const isStale = !s.liveCheckedAt || (now.getTime() - lastChecked) > CACHE_TTL_MS

      if (!isStale) {
        return s
      }

      const kickInfo = await fetchKickChannel(s.kickSlug)

      if (kickInfo) {
        try {
          const updated = await db.streamer.update({
            where: { id: s.id },
            data: {
              avatar: kickInfo.avatar || s.avatar, // keep existing avatar if none fetched
              isLive: kickInfo.isLive,
              liveTitle: kickInfo.title,
              liveViewerCount: kickInfo.viewers,
              liveCheckedAt: now,
            },
          })
          return updated
        } catch (e: any) {
          console.error(`Failed to update database for streamer "${s.kickSlug}":`, e?.message ?? e)
          return s
        }
      } else {
        // Kick API is down, rate-limited, or timed out.
        // Fall back to last known status, but update liveCheckedAt to avoid hammering the endpoint.
        try {
          const updated = await db.streamer.update({
            where: { id: s.id },
            data: {
              liveCheckedAt: now,
            },
          })
          return updated
        } catch (e) {
          // If even the DB write fails, return the current streamer row unmodified
          return s
        }
      }
    })
  )

  return updatedStreamers
}

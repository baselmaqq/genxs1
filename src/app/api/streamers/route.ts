import { NextResponse } from 'next/server'
import { getStreamersWithLiveStatus } from '@/lib/kick'

export const dynamic = 'force-dynamic'

/**
 * Public streamers list (updates and queries live status and avatars dynamically with cache).
 */
export async function GET() {
  try {
    const streamers = await getStreamersWithLiveStatus()

    const payload = streamers.map((s) => ({
      id: s.id,
      name: s.name,
      kickSlug: s.kickSlug,
      kickUrl: s.kickUrl,
      avatar: s.avatar,
      description: s.description,
      order: s.order,
      enabled: s.enabled,
      isLive: s.isLive,
      liveTitle: s.liveTitle,
      liveViewerCount: s.liveViewerCount,
      liveCheckedAt: s.liveCheckedAt,
    }))

    return NextResponse.json({ streamers: payload })
  } catch (error: any) {
    console.error('Error in /api/streamers:', error?.message ?? error)
    return NextResponse.json({ error: 'internal_error', streamers: [] }, { status: 500 })
  }
}

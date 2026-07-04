import { NextResponse } from 'next/server'
import { getStreamersWithLiveStatus } from '@/lib/kick'

export const dynamic = 'force-dynamic'

/**
 * Public live-status check.
 *
 * Checks and automatically refreshes Kick live status and avatars,
 * falling back to the database-cached state if Kick's API is unavailable.
 */
export async function GET() {
  try {
    const streamers = await getStreamersWithLiveStatus()
    const payload = streamers.map((s) => ({
      kickSlug: s.kickSlug,
      isLive: s.isLive,
      liveTitle: s.liveTitle,
      liveViewerCount: s.liveViewerCount,
      avatar: s.avatar,
    }))
    return NextResponse.json({ streamers: payload })
  } catch (error: any) {
    console.error('Error in /api/live-status:', error?.message ?? error)
    return NextResponse.json({ streamers: [], error: true })
  }
}

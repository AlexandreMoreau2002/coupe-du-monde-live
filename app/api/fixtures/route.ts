import { NextResponse } from 'next/server'

import type { ApiFixture } from '@/lib/api-football/types'
import { isLive } from '@/lib/api-football/types'
import { fetchWorldCupFixtures } from '@/lib/football-data/client'
import { getCached, peekCached } from '@/lib/cache'
import { MOCK_FIXTURES } from '@/mock-data'

const CACHE_KEY = 'fixtures'
const LIVE_TTL_MS = 10 * 60 * 1000
const IDLE_TTL_MS = 60 * 60 * 1000

function resolveTtl(): number {
  const cached = peekCached<ApiFixture[]>(CACHE_KEY)
  const hasLiveMatch = cached?.data.some(isLive) ?? false
  return hasLiveMatch ? LIVE_TTL_MS : IDLE_TTL_MS
}

export async function GET() {
  if (process.env.USE_MOCK_DATA === 'true') {
    return NextResponse.json({ fixtures: MOCK_FIXTURES, updatedAt: Date.now(), stale: false })
  }

  try {
    const result = await getCached(CACHE_KEY, resolveTtl(), fetchWorldCupFixtures)
    return NextResponse.json({
      fixtures: result.data,
      updatedAt: result.updatedAt,
      stale: result.stale,
    })
  } catch (error) {
    console.error('Failed to load fixtures, serving empty/stale response:', error)
    return NextResponse.json({ fixtures: [], updatedAt: null, stale: true })
  }
}

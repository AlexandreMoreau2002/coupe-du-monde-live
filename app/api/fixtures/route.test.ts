import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/lib/football-data/client', () => ({
  fetchWorldCupFixtures: vi.fn(),
}))

import { fetchWorldCupFixtures } from '@/lib/football-data/client'
import { __resetCacheForTests } from '@/lib/cache'
import { GET } from './route'

describe('GET /api/fixtures', () => {
  beforeEach(() => {
    __resetCacheForTests()
  })

  afterEach(() => {
    vi.clearAllMocks()
    vi.useRealTimers()
  })

  it('returns fixtures from the upstream client on first call', async () => {
    vi.mocked(fetchWorldCupFixtures).mockResolvedValue([])

    const res = await GET()
    const body = await res.json()

    expect(body.fixtures).toEqual([])
    expect(body.stale).toBe(false)
    expect(fetchWorldCupFixtures).toHaveBeenCalledTimes(1)
  })

  it('returns an empty, stale payload instead of throwing when upstream fails and no cache exists', async () => {
    vi.mocked(fetchWorldCupFixtures).mockRejectedValue(new Error('upstream down'))

    const res = await GET()
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.fixtures).toEqual([])
    expect(body.stale).toBe(true)
  })

  it('uses the 10min live TTL instead of the 1h idle TTL once cached data shows a match in progress', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(0)

    const liveFixture = {
      fixture: { id: 1, date: '2026-07-02T00:00:00Z', status: { long: 'First Half', short: '1H' as const, elapsed: 10 } },
      league: { round: 'Round of 16' },
      teams: {
        home: { id: 1, name: 'Team A', logo: '', winner: null },
        away: { id: 2, name: 'Team B', logo: '', winner: null },
      },
      goals: { home: 0, away: 0 },
    }
    vi.mocked(fetchWorldCupFixtures).mockResolvedValue([liveFixture])

    await GET()
    expect(fetchWorldCupFixtures).toHaveBeenCalledTimes(1)

    vi.setSystemTime(5 * 60 * 1000)
    await GET()
    expect(fetchWorldCupFixtures).toHaveBeenCalledTimes(1)

    vi.setSystemTime(10 * 60 * 1000 + 1000)
    await GET()
    expect(fetchWorldCupFixtures).toHaveBeenCalledTimes(2)
  })
})

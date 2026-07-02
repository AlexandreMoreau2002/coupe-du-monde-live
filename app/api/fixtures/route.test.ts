import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/lib/api-football/client', () => ({
  fetchWorldCupFixtures: vi.fn(),
}))

import { fetchWorldCupFixtures } from '@/lib/api-football/client'
import { resetCache } from '@/lib/cache'
import { GET } from './route'

describe('GET /api/fixtures', () => {
  beforeEach(() => {
    resetCache()
  })

  afterEach(() => {
    vi.clearAllMocks()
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
})

import { afterEach, describe, expect, it, vi } from 'vitest'

import { fetchWorldCupFixtures } from './client'

describe('fetchWorldCupFixtures', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  })

  it('requests the World Cup 2026 fixtures with the auth header and returns the response array', async () => {
    vi.stubEnv('API_FOOTBALL_KEY', 'test-key')
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ response: [{ fixture: { id: 1 } }] }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const fixtures = await fetchWorldCupFixtures()

    expect(fixtures).toEqual([{ fixture: { id: 1 } }])
    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toBe('https://v3.football.api-sports.io/fixtures?league=1&season=2026')
    expect(options.headers['x-apisports-key']).toBe('test-key')
  })

  it('throws if the API key is not configured', async () => {
    vi.stubEnv('API_FOOTBALL_KEY', '')

    await expect(fetchWorldCupFixtures()).rejects.toThrow('API_FOOTBALL_KEY')
  })

  it('throws if the response is not ok', async () => {
    vi.stubEnv('API_FOOTBALL_KEY', 'test-key')
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 429 }))

    await expect(fetchWorldCupFixtures()).rejects.toThrow('429')
  })
})

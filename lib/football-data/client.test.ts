import { afterEach, describe, expect, it, vi } from 'vitest'

import { fetchWorldCupFixtures } from './client'

const match = {
  id: 42,
  utcDate: '2026-07-04T18:00:00Z',
  status: 'FINISHED',
  minute: 90,
  stage: 'LAST_16',
  homeTeam: { id: 1, name: 'France', crest: 'france.svg' },
  awayTeam: { id: 2, name: 'Belgique', crest: 'belgium.svg' },
  score: { winner: 'HOME_TEAM', fullTime: { home: 2, away: 1 } },
}

describe('fetchWorldCupFixtures', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  })

  it('requests World Cup 2026 with the private auth header and normalizes matches', async () => {
    vi.stubEnv('FOOTBALL_DATA_API_KEY', 'test-key')
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ matches: [match] }) })
    vi.stubGlobal('fetch', fetchMock)

    const fixtures = await fetchWorldCupFixtures()

    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.football-data.org/v4/competitions/WC/matches?season=2026',
      { headers: { 'X-Auth-Token': 'test-key' } },
    )
    expect(fixtures[0]).toEqual({
      fixture: { id: 42, date: match.utcDate, status: { long: 'FINISHED', short: 'FT', elapsed: 90 } },
      league: { round: 'Round of 16' },
      teams: {
        home: { id: 1, name: 'France', logo: 'france.svg', winner: true },
        away: { id: 2, name: 'Belgique', logo: 'belgium.svg', winner: false },
      },
      goals: { home: 2, away: 1 },
    })
  })

  it('maps scheduled and live states used by the UI', async () => {
    vi.stubEnv('FOOTBALL_DATA_API_KEY', 'test-key')
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ matches: [
        { ...match, id: 1, status: 'TIMED', minute: null, stage: 'LAST_32', score: { winner: null, fullTime: { home: null, away: null } } },
        { ...match, id: 2, status: 'IN_PLAY', minute: 68, stage: 'QUARTER_FINALS', score: { winner: null, fullTime: { home: 1, away: 1 } } },
      ] }),
    }))

    const fixtures = await fetchWorldCupFixtures()

    expect(fixtures[0].fixture.status.short).toBe('NS')
    expect(fixtures[0].league.round).toBe('Round of 32')
    expect(fixtures[1].fixture.status.short).toBe('2H')
    expect(fixtures[1].league.round).toBe('Quarter-finals')
  })

  it('rejects missing credentials, HTTP failures, malformed payloads, and unknown statuses', async () => {
    vi.stubEnv('FOOTBALL_DATA_API_KEY', '')
    await expect(fetchWorldCupFixtures()).rejects.toThrow('FOOTBALL_DATA_API_KEY')

    vi.stubEnv('FOOTBALL_DATA_API_KEY', 'test-key')
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 429 }))
    await expect(fetchWorldCupFixtures()).rejects.toThrow('429')

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({}) }))
    await expect(fetchWorldCupFixtures()).rejects.toThrow('invalid response')

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ matches: [{ ...match, status: 'MYSTERY' }] }) }))
    await expect(fetchWorldCupFixtures()).rejects.toThrow('MYSTERY')
  })
})

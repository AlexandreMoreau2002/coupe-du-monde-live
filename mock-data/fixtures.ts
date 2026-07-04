import type { ApiFixture, FixtureStatusShort } from '@/lib/api-football/types'
import { MOCK_TEAMS } from './teams'
import type { MockTeam } from './teams'

let nextId = 900000

function makeFixture(
  round: string,
  home: MockTeam,
  away: MockTeam,
  status: FixtureStatusShort,
  date: string,
  score: [number, number] | null = null,
  elapsed: number | null = null
): ApiFixture {
  const id = nextId++
  const homeGoals = score ? score[0] : null
  const awayGoals = score ? score[1] : null
  const homeWon = status === 'FT' && homeGoals !== null && awayGoals !== null ? homeGoals > awayGoals : null

  return {
    fixture: {
      id,
      date,
      status: { long: status, short: status, elapsed },
    },
    league: { round },
    teams: {
      home: { id: home.id, name: home.name, logo: home.logo, winner: homeWon },
      away: { id: away.id, name: away.name, logo: away.logo, winner: homeWon === null ? null : !homeWon },
    },
    goals: { home: homeGoals, away: awayGoals },
  }
}

const team = (index: number): MockTeam => MOCK_TEAMS[index]

// Round of 32 — all finished. Winners: mostly the first-listed team, with a
// few upsets (Australie, Maroc, Danemark, Iran) so the bracket doesn't look
// perfectly predictable.
const ROUND_OF_32: ApiFixture[] = [
  makeFixture('Round of 32', team(0), team(1), 'FT', '2026-07-01T16:00:00+00:00', [2, 0]), // France
  makeFixture('Round of 32', team(2), team(3), 'FT', '2026-07-01T20:00:00+00:00', [1, 2]), // Australie (upset)
  makeFixture('Round of 32', team(4), team(5), 'FT', '2026-07-01T16:00:00+00:00', [1, 0]), // Japon
  makeFixture('Round of 32', team(6), team(7), 'FT', '2026-07-01T20:00:00+00:00', [3, 1]), // Brésil
  makeFixture('Round of 32', team(8), team(9), 'FT', '2026-07-01T16:00:00+00:00', [2, 1]), // Angleterre
  makeFixture('Round of 32', team(10), team(11), 'FT', '2026-07-01T20:00:00+00:00', [1, 2]), // Maroc (upset)
  makeFixture('Round of 32', team(12), team(13), 'FT', '2026-07-01T16:00:00+00:00', [2, 0]), // Portugal
  makeFixture('Round of 32', team(14), team(15), 'FT', '2026-07-01T20:00:00+00:00', [3, 1]), // Pays-Bas
  makeFixture('Round of 32', team(16), team(17), 'FT', '2026-07-02T16:00:00+00:00', [2, 0]), // Allemagne
  makeFixture('Round of 32', team(18), team(19), 'FT', '2026-07-02T20:00:00+00:00', [0, 1]), // Belgique
  makeFixture('Round of 32', team(20), team(21), 'FT', '2026-07-02T16:00:00+00:00', [1, 2]), // Danemark (upset)
  makeFixture('Round of 32', team(22), team(23), 'FT', '2026-07-02T20:00:00+00:00', [2, 1]), // Uruguay
  makeFixture('Round of 32', team(24), team(25), 'FT', '2026-07-02T16:00:00+00:00', [3, 0]), // Colombie
  makeFixture('Round of 32', team(26), team(27), 'FT', '2026-07-02T20:00:00+00:00', [0, 1]), // Iran (upset)
  makeFixture('Round of 32', team(28), team(29), 'FT', '2026-07-02T16:00:00+00:00', [2, 1]), // Cameroun
  makeFixture('Round of 32', team(30), team(31), 'FT', '2026-07-02T20:00:00+00:00', [1, 0]), // Tunisie
]

// Round of 16 — pairs of Round of 32 winners, in bracket order. Mix of
// finished, one live, and two upcoming so /live and /calendrier both have
// something real to show.
const ROUND_OF_16: ApiFixture[] = [
  makeFixture('Round of 16', team(0), team(3), 'FT', '2026-07-03T16:00:00+00:00', [2, 1]), // France vs Australie
  makeFixture('Round of 16', team(4), team(6), 'FT', '2026-07-03T20:00:00+00:00', [0, 2]), // Japon vs Brésil
  makeFixture('Round of 16', team(8), team(11), 'FT', '2026-07-03T16:00:00+00:00', [1, 1]), // Angleterre vs Maroc
  makeFixture('Round of 16', team(12), team(14), 'FT', '2026-07-03T20:00:00+00:00', [2, 0]), // Portugal vs Pays-Bas
  makeFixture('Round of 16', team(16), team(19), 'FT', '2026-07-03T16:00:00+00:00', [3, 1]), // Allemagne vs Belgique
  makeFixture('Round of 16', team(21), team(22), '1H', '2026-07-03T20:00:00+00:00', [1, 1], 62), // Danemark vs Uruguay — LIVE
  makeFixture('Round of 16', team(24), team(27), 'NS', '2026-07-04T18:00:00+00:00'), // Colombie vs Iran
  makeFixture('Round of 16', team(28), team(30), 'NS', '2026-07-05T18:00:00+00:00'), // Cameroun vs Tunisie
]

export const MOCK_FIXTURES: ApiFixture[] = [...ROUND_OF_32, ...ROUND_OF_16]

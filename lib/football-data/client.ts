import type { ApiFixture, ApiTeam, FixtureStatusShort } from '@/lib/api-football/types'

interface FootballDataTeam {
  id: number
  name: string
  crest: string | null
}

interface FootballDataMatch {
  id: number
  utcDate: string
  status: string
  minute: number | null
  stage: string
  homeTeam: FootballDataTeam | null
  awayTeam: FootballDataTeam | null
  score: {
    winner: 'HOME_TEAM' | 'AWAY_TEAM' | 'DRAW' | null
    fullTime: { home: number | null; away: number | null }
  }
}

const ENDPOINT = 'https://api.football-data.org/v4/competitions/WC/matches?season=2026'

const ROUND_NAMES: Record<string, string> = {
  LAST_32: 'Round of 32',
  LAST_16: 'Round of 16',
  QUARTER_FINALS: 'Quarter-finals',
  SEMI_FINALS: 'Semi-finals',
  FINAL: 'Final',
  THIRD_PLACE: '3rd Place Final',
  GROUP_STAGE: 'Group Stage',
}

function statusFor(match: FootballDataMatch): FixtureStatusShort {
  switch (match.status) {
    case 'SCHEDULED':
    case 'TIMED': return 'NS'
    case 'IN_PLAY': return (match.minute ?? 0) <= 45 ? '1H' : '2H'
    case 'PAUSED': return 'HT'
    case 'FINISHED': return 'FT'
    case 'POSTPONED': return 'PST'
    case 'CANCELLED': return 'CANC'
    case 'SUSPENDED': return 'SUSP'
    default: throw new Error(`Unsupported football-data.org status: ${match.status}`)
  }
}

function teamFor(team: FootballDataTeam | null, matchId: number, side: 'home' | 'away', winner: FootballDataMatch['score']['winner']): ApiTeam {
  const isWinner = winner === 'DRAW' || winner === null ? null : winner === (side === 'home' ? 'HOME_TEAM' : 'AWAY_TEAM')
  return {
    id: team?.id ?? -(matchId * 2 + (side === 'away' ? 1 : 0)),
    name: team?.name ?? 'TBD',
    logo: team?.crest ?? '',
    winner: isWinner,
  }
}

function isResponse(value: unknown): value is { matches: FootballDataMatch[] } {
  return typeof value === 'object' && value !== null && Array.isArray((value as { matches?: unknown }).matches)
}

function normalize(match: FootballDataMatch): ApiFixture {
  return {
    fixture: {
      id: match.id,
      date: match.utcDate,
      status: { long: match.status, short: statusFor(match), elapsed: match.minute },
    },
    league: { round: ROUND_NAMES[match.stage] ?? match.stage },
    teams: {
      home: teamFor(match.homeTeam, match.id, 'home', match.score.winner),
      away: teamFor(match.awayTeam, match.id, 'away', match.score.winner),
    },
    goals: { home: match.score.fullTime.home, away: match.score.fullTime.away },
  }
}

export async function fetchWorldCupFixtures(): Promise<ApiFixture[]> {
  const apiKey = process.env.FOOTBALL_DATA_API_KEY
  if (!apiKey) throw new Error('FOOTBALL_DATA_API_KEY is not set')

  const response = await fetch(ENDPOINT, { headers: { 'X-Auth-Token': apiKey } })
  if (!response.ok) throw new Error(`football-data.org request failed: ${response.status}`)

  const body: unknown = await response.json()
  if (!isResponse(body)) throw new Error('football-data.org returned an invalid response')
  return body.matches.map(normalize)
}

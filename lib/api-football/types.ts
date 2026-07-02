export const LIVE_STATUSES = ['1H', 'HT', '2H', 'ET', 'BT', 'P', 'SUSP', 'INT'] as const

export type FixtureStatusShort =
  | 'TBD'
  | 'NS'
  | '1H'
  | 'HT'
  | '2H'
  | 'ET'
  | 'BT'
  | 'P'
  | 'SUSP'
  | 'INT'
  | 'FT'
  | 'AET'
  | 'PEN'
  | 'PST'
  | 'CANC'
  | 'ABD'
  | 'AWD'
  | 'WO'

export interface ApiTeam {
  id: number
  name: string
  logo: string
  winner: boolean | null
}

export interface ApiFixture {
  fixture: {
    id: number
    date: string
    status: {
      long: string
      short: FixtureStatusShort
      elapsed: number | null
    }
  }
  league: {
    round: string
  }
  teams: {
    home: ApiTeam
    away: ApiTeam
  }
  goals: {
    home: number | null
    away: number | null
  }
}

export interface ApiFixturesResponse {
  response: ApiFixture[]
}

export function isLive(fixture: ApiFixture): boolean {
  return (LIVE_STATUSES as readonly string[]).includes(fixture.fixture.status.short)
}

import type { ApiFixture, ApiTeam } from '@/lib/api-football/types'

export type BracketState = 'qualified' | 'pending' | 'eliminated'
export type ConnectionLevel = 'team' | 'r32' | 'r16' | 'qf' | 'sf'

export interface RadialTeam {
  id: number
  name: string
  logo: string
  angle: number
  x: number
  y: number
  state: BracketState
}

export interface RadialConnection {
  d: string
  level: ConnectionLevel
  state: BracketState
}

export interface RadialBracket {
  teams: RadialTeam[]
  connections: RadialConnection[]
}

export const CENTER = 450
export const RADII = { teams: 408, r32: 330, r16: 258, qf: 192, sf: 128 } as const

const TEAM_STEP = 360 / 32
const FINISHED_STATUSES = new Set(['FT', 'AET', 'PEN'])

export function toXY(radius: number, degrees: number): [number, number] {
  const radians = ((degrees - 90) * Math.PI) / 180
  return [
    Math.round((CENTER + radius * Math.cos(radians)) * 100) / 100,
    Math.round((CENTER + radius * Math.sin(radians)) * 100) / 100,
  ]
}

export const teamAngle = (index: number) => index * TEAM_STEP
export const r32Angle = (index: number) => (2 * index + 0.5) * TEAM_STEP
export const r16Angle = (index: number) => (4 * index + 1.5) * TEAM_STEP
export const qfAngle = (index: number) => (8 * index + 3.5) * TEAM_STEP
export const sfAngle = (index: number) => (16 * index + 7.5) * TEAM_STEP

export function arcPath(fromRadius: number, fromAngle: number, toRadius: number, toAngle: number): string {
  const [x1, y1] = toXY(fromRadius, fromAngle)
  const [arcX, arcY] = toXY(fromRadius, toAngle)
  const [x2, y2] = toXY(toRadius, toAngle)
  const delta = ((toAngle - fromAngle) + 360) % 360
  if (delta < 0.08 || delta > 359.92) return `M${x1.toFixed(2)},${y1.toFixed(2)} L${x2.toFixed(2)},${y2.toFixed(2)}`
  return `M${x1.toFixed(2)},${y1.toFixed(2)} A${fromRadius},${fromRadius} 0 0,${delta <= 180 ? 1 : 0} ${arcX.toFixed(2)},${arcY.toFixed(2)} L${x2.toFixed(2)},${y2.toFixed(2)}`
}

function teamState(team: ApiTeam, fixture: ApiFixture): BracketState {
  if (!FINISHED_STATUSES.has(fixture.fixture.status.short) || team.winner === null) return 'pending'
  return team.winner ? 'qualified' : 'eliminated'
}

function roundFixtures(fixtures: ApiFixture[], round: string): ApiFixture[] {
  return fixtures.filter((fixture) => fixture.league.round === round)
}

function matchState(fixture: ApiFixture | undefined): BracketState {
  if (!fixture || !FINISHED_STATUSES.has(fixture.fixture.status.short)) return 'pending'
  return 'qualified'
}

function orderFromNextRound(fixtures: ApiFixture[], nextRound: ApiFixture[]): ApiFixture[] {
  if (nextRound.length * 2 !== fixtures.length) return fixtures

  const ordered: ApiFixture[] = []
  const used = new Set<number>()
  for (const nextFixture of nextRound) {
    for (const nextTeam of [nextFixture.teams.home, nextFixture.teams.away]) {
      const source = fixtures.find((fixture) =>
        !used.has(fixture.fixture.id)
        && [fixture.teams.home, fixture.teams.away].some((team) => team.id === nextTeam.id && team.winner === true)
      )
      if (source) {
        ordered.push(source)
        used.add(source.fixture.id)
      }
    }
  }
  return ordered.length === fixtures.length ? ordered : fixtures
}

export function buildRadialBracket(fixtures: ApiFixture[]): RadialBracket {
  const round16 = roundFixtures(fixtures, 'Round of 16')
  const round32 = orderFromNextRound(roundFixtures(fixtures, 'Round of 32'), round16)
  if (round32.length !== 16) return { teams: [], connections: [] }

  const teams = round32.flatMap((fixture) => [fixture.teams.home, fixture.teams.away]).map((team, index) => {
    const fixture = round32[Math.floor(index / 2)]
    const angle = teamAngle(index)
    const [x, y] = toXY(RADII.teams, angle)
    return { id: team.id, name: team.name, logo: team.logo, angle, x, y, state: teamState(team, fixture) }
  })

  const quarterFinals = roundFixtures(fixtures, 'Quarter-finals')
  const semiFinals = roundFixtures(fixtures, 'Semi-finals')
  const connections: RadialConnection[] = []

  teams.forEach((team, index) => connections.push({
    d: arcPath(RADII.teams, teamAngle(index), RADII.r32, r32Angle(Math.floor(index / 2))),
    level: 'team',
    state: team.state,
  }))
  round32.forEach((fixture, index) => connections.push({
    d: arcPath(RADII.r32, r32Angle(index), RADII.r16, r16Angle(Math.floor(index / 2))),
    level: 'r32',
    state: matchState(fixture),
  }))
  Array.from({ length: 8 }, (_, index) => connections.push({
    d: arcPath(RADII.r16, r16Angle(index), RADII.qf, qfAngle(Math.floor(index / 2))),
    level: 'r16',
    state: matchState(round16[index]),
  }))
  Array.from({ length: 4 }, (_, index) => connections.push({
    d: arcPath(RADII.qf, qfAngle(index), RADII.sf, sfAngle(Math.floor(index / 2))),
    level: 'qf',
    state: matchState(quarterFinals[index]),
  }))
  Array.from({ length: 2 }, (_, index) => {
    const [x, y] = toXY(RADII.sf, sfAngle(index))
    connections.push({ d: `M${x.toFixed(2)},${y.toFixed(2)} L${CENTER},${CENTER}`, level: 'sf', state: matchState(semiFinals[index]) })
  })

  return { teams, connections }
}

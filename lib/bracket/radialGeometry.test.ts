import { describe, expect, it } from 'vitest'

import type { ApiFixture } from '@/lib/api-football/types'
import {
  RADII,
  arcPath,
  buildRadialBracket,
  qfAngle,
  r16Angle,
  r32Angle,
  sfAngle,
  teamAngle,
  toXY,
} from './radialGeometry'

function fixture(id: number, winner: 'home' | 'away' | null = 'home'): ApiFixture {
  return {
    fixture: {
      id,
      date: `2026-06-${String(id).padStart(2, '0')}T18:00:00Z`,
      status: { long: winner ? 'Match Finished' : 'Not Started', short: winner ? 'FT' : 'NS', elapsed: winner ? 90 : null },
    },
    league: { round: 'Round of 32' },
    teams: {
      home: { id: id * 2, name: `Home ${id}`, logo: `/home-${id}.png`, winner: winner === null ? null : winner === 'home' },
      away: { id: id * 2 + 1, name: `Away ${id}`, logo: `/away-${id}.png`, winner: winner === null ? null : winner === 'away' },
    },
    goals: { home: winner === null ? null : 1, away: winner === null ? null : 0 },
  }
}

function nextFixture(id: number, home: ApiFixture, away: ApiFixture): ApiFixture {
  const result = fixture(id, null)
  result.league.round = 'Round of 16'
  result.teams.home = home.teams.home
  result.teams.away = away.teams.home
  return result
}

describe('radial geometry', () => {
  it('places zero degrees at the top and advances clockwise', () => {
    expect(toXY(RADII.teams, 0)).toEqual([450, 42])
    expect(toXY(RADII.teams, 90)).toEqual([858, 450])
  })

  it('centres every round on its source cluster', () => {
    expect(teamAngle(1)).toBe(11.25)
    expect(r32Angle(0)).toBe(5.625)
    expect(r16Angle(0)).toBe(16.875)
    expect(qfAngle(0)).toBe(39.375)
    expect(sfAngle(0)).toBe(84.375)
  })

  it('creates an arc followed by an inward radial segment', () => {
    expect(arcPath(RADII.teams, 0, RADII.r32, r32Angle(0))).toContain(`A${RADII.teams},${RADII.teams}`)
    expect(arcPath(RADII.teams, 0, RADII.r32, 0)).toBe('M450.00,42.00 L450.00,120.00')
  })
})

describe('buildRadialBracket', () => {
  it('builds 32 ordered team slots and the complete radial tree', () => {
    const output = buildRadialBracket(Array.from({ length: 16 }, (_, index) => fixture(index + 1)))

    expect(output.teams).toHaveLength(32)
    expect(output.teams[0]).toMatchObject({ name: 'Home 1', logo: '/home-1.png', state: 'qualified' })
    expect(output.teams[1]).toMatchObject({ name: 'Away 1', state: 'eliminated' })
    expect(output.connections).toHaveLength(62)
    expect(output.connections.filter((connection) => connection.level === 'team')).toHaveLength(32)
    expect(output.connections.filter((connection) => connection.level === 'r32')).toHaveLength(16)
    expect(output.connections.filter((connection) => connection.level === 'r16')).toHaveLength(8)
    expect(output.connections.filter((connection) => connection.level === 'qf')).toHaveLength(4)
    expect(output.connections.filter((connection) => connection.level === 'sf')).toHaveLength(2)
  })

  it('keeps unplayed teams and their branches pending', () => {
    const fixtures = Array.from({ length: 16 }, (_, index) => fixture(index + 1))
    fixtures[0] = fixture(1, null)
    const output = buildRadialBracket(fixtures)

    expect(output.teams[0].state).toBe('pending')
    expect(output.teams[1].state).toBe('pending')
    expect(output.connections[0].state).toBe('pending')
    expect(output.connections[1].state).toBe('pending')
  })

  it('preserves the provider bracket order instead of regrouping fixtures by kickoff time', () => {
    const fixtures = Array.from({ length: 16 }, (_, index) => fixture(index + 1))
    fixtures[0].fixture.date = '2026-07-02T20:00:00Z'
    fixtures[1].fixture.date = '2026-07-01T16:00:00Z'

    const output = buildRadialBracket(fixtures)

    expect(output.teams.slice(0, 4).map((team) => team.name)).toEqual([
      'Home 1',
      'Away 1',
      'Home 2',
      'Away 2',
    ])
  })

  it('reconstructs the outer bracket order from the published next-round matchups', () => {
    const round32 = Array.from({ length: 16 }, (_, index) => fixture(index + 1))
    const providerOrder = [round32[0], round32[2], round32[1], ...round32.slice(3)]
    const round16 = [
      nextFixture(101, round32[0], round32[1]),
      nextFixture(102, round32[2], round32[3]),
      nextFixture(103, round32[4], round32[5]),
      nextFixture(104, round32[6], round32[7]),
      nextFixture(105, round32[8], round32[9]),
      nextFixture(106, round32[10], round32[11]),
      nextFixture(107, round32[12], round32[13]),
      nextFixture(108, round32[14], round32[15]),
    ]

    const output = buildRadialBracket([...providerOrder, ...round16])

    expect(output.teams.slice(0, 8).map((team) => team.name)).toEqual([
      'Home 1', 'Away 1', 'Home 2', 'Away 2',
      'Home 3', 'Away 3', 'Home 4', 'Away 4',
    ])
  })

  it('returns an empty tree until all 16 Round-of-32 fixtures are available', () => {
    expect(buildRadialBracket([fixture(1)]).teams).toEqual([])
    expect(buildRadialBracket([fixture(1)]).connections).toEqual([])
  })
})

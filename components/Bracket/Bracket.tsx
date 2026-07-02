'use client'

import { BRACKET_ROUNDS, ringIndexForRound } from '@/lib/bracket/rounds'
import { pairSlotForNextRound, slotPosition } from '@/lib/bracket/layout'
import type { ApiFixture } from '@/lib/api-football/types'
import { BracketConnector } from './BracketConnector'
import { BracketSlot } from './BracketSlot'

const QUADRANT_COLORS = ['#e11d48', '#eab308', '#22c55e', '#3b82f6']

interface BracketProps {
  fixtures: ApiFixture[]
}

function fixturesByRing(fixtures: ApiFixture[]): ApiFixture[][] {
  const rings: ApiFixture[][] = BRACKET_ROUNDS.map(() => [])

  for (const fixture of fixtures) {
    const ringIndex = ringIndexForRound(fixture.league.round)
    if (ringIndex === null) continue
    rings[ringIndex].push(fixture)
  }

  for (const ring of rings) {
    ring.sort((a, b) => a.fixture.date.localeCompare(b.fixture.date))
  }

  return rings
}

export function Bracket({ fixtures }: BracketProps) {
  const rings = fixturesByRing(fixtures)

  return (
    <svg viewBox="-450 -450 900 900" className="h-full w-full">
      <circle r={40} className="fill-yellow-500" />
      {rings.map((ring, ringIndex) =>
        ring.flatMap((fixture, slotIndex) => {
          const slotCount = ring.length * 2
          const homePos = slotPosition(ringIndex, slotIndex * 2, slotCount)
          const awayPos = slotPosition(ringIndex, slotIndex * 2 + 1, slotCount)
          const quadrant = Math.floor((slotIndex / ring.length) * QUADRANT_COLORS.length)
          const color = QUADRANT_COLORS[quadrant] ?? QUADRANT_COLORS[0]

          const nextRing = rings[ringIndex + 1]
          const connectors = nextRing && nextRing.length > 0
            ? [
                <BracketConnector
                  key={`${fixture.fixture.id}-connector`}
                  from={homePos}
                  to={slotPosition(ringIndex + 1, pairSlotForNextRound(slotIndex), nextRing.length)}
                  color={color}
                />,
              ]
            : []

          return [
            <BracketSlot key={`${fixture.fixture.id}-home`} position={homePos} team={fixture.teams.home} />,
            <BracketSlot key={`${fixture.fixture.id}-away`} position={awayPos} team={fixture.teams.away} />,
            ...connectors,
          ]
        })
      )}
    </svg>
  )
}

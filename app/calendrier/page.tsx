'use client'

import type { ApiFixture } from '@/lib/api-football/types'
import { MatchCard } from '@/components/MatchCard'
import { StatusScreen } from '@/components/StatusScreen'
import { useFixtures } from '@/lib/hooks/useFixtures'

function groupByDate(fixtures: ApiFixture[]): Map<string, ApiFixture[]> {
  const groups = new Map<string, ApiFixture[]>()
  for (const fixture of fixtures) {
    const day = fixture.fixture.date.slice(0, 10)
    const existing = groups.get(day) ?? []
    existing.push(fixture)
    groups.set(day, existing)
  }

  for (const dayFixtures of groups.values()) {
    dayFixtures.sort((a, b) => a.fixture.date.localeCompare(b.fixture.date))
  }

  return groups
}

export default function CalendrierPage() {
  const { fixtures, loading } = useFixtures()
  const upcoming = fixtures.filter((fixture) => fixture.fixture.status.short === 'NS')
  const groups = groupByDate(upcoming)

  if (loading) {
    return <StatusScreen message="Chargement..." />
  }

  if (upcoming.length === 0) {
    return <StatusScreen message="Aucun match à venir pour le moment." />
  }

  return (
    <div className="flex flex-col gap-6 p-6">
      {Array.from(groups.entries())
        .sort(([dayA], [dayB]) => dayA.localeCompare(dayB))
        .map(([day, dayFixtures]) => (
          <section key={day}>
            <h2 className="mb-2 text-sm font-semibold uppercase text-gray-400">{day}</h2>
            <div className="flex flex-col gap-3">
              {dayFixtures.map((fixture) => (
                <MatchCard key={fixture.fixture.id} fixture={fixture} />
              ))}
            </div>
          </section>
        ))}
    </div>
  )
}

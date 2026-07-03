'use client'

import { isLive } from '@/lib/api-football/types'
import { MatchCard } from '@/components/MatchCard'
import { StatusScreen } from '@/components/StatusScreen'
import { useFixtures } from '@/lib/hooks/useFixtures'

export default function LivePage() {
  const { fixtures, loading } = useFixtures()
  const liveFixtures = fixtures.filter(isLive)

  if (loading) {
    return <StatusScreen message="Chargement..." />
  }

  if (liveFixtures.length === 0) {
    return <StatusScreen message="Aucun match en cours pour le moment." />
  }

  return (
    <div className="flex flex-col gap-3 p-6">
      {liveFixtures.map((fixture) => (
        <MatchCard key={fixture.fixture.id} fixture={fixture} />
      ))}
    </div>
  )
}

'use client'

import { isLive } from '@/lib/api-football/types'
import { MatchCard } from '@/components/MatchCard'
import { useFixtures } from '@/lib/hooks/useFixtures'

export default function LivePage() {
  const { fixtures, loading } = useFixtures()
  const liveFixtures = fixtures.filter(isLive)

  if (loading) {
    return <p className="p-8 text-center text-gray-400">Chargement...</p>
  }

  if (liveFixtures.length === 0) {
    return <p className="p-8 text-center text-gray-400">Aucun match en cours pour le moment.</p>
  }

  return (
    <div className="flex flex-col gap-3 p-6">
      {liveFixtures.map((fixture) => (
        <MatchCard key={fixture.fixture.id} fixture={fixture} />
      ))}
    </div>
  )
}

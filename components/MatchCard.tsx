import { isLive } from '@/lib/api-football/types'
import type { ApiFixture } from '@/lib/api-football/types'

interface MatchCardProps {
  fixture: ApiFixture
}

export function MatchCard({ fixture }: MatchCardProps) {
  const { teams, goals, fixture: fixtureInfo } = fixture
  const live = isLive(fixture)

  return (
    <div className="flex items-center justify-between rounded-lg bg-gray-900 p-4 text-gray-100">
      <div className="flex items-center gap-2">
        <img src={teams.home.logo} alt={teams.home.name} className="h-6 w-6" />
        <span>{teams.home.name}</span>
      </div>
      <div className="text-center">
        <p className="text-lg font-semibold">
          {goals.home ?? '-'} : {goals.away ?? '-'}
        </p>
        <p className="text-xs text-gray-400">
          {live ? `${fixtureInfo.status.elapsed}'` : fixtureInfo.status.long}
        </p>
      </div>
      <div className="flex items-center gap-2">
        <span>{teams.away.name}</span>
        <img src={teams.away.logo} alt={teams.away.name} className="h-6 w-6" />
      </div>
    </div>
  )
}

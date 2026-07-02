import type { ApiTeam } from '@/lib/api-football/types'
import type { Point } from '@/lib/bracket/layout'

interface BracketSlotProps {
  position: Point
  team: ApiTeam | null
}

export function BracketSlot({ position, team }: BracketSlotProps) {
  if (!team) {
    return (
      <g transform={`translate(${position.x}, ${position.y})`}>
        <circle r={18} className="fill-none stroke-gray-600 stroke-dashed" strokeDasharray="4 3" />
      </g>
    )
  }

  return (
    <g transform={`translate(${position.x}, ${position.y})`}>
      <image href={team.logo} x={-14} y={-14} width={28} height={28} />
      <text y={30} textAnchor="middle" className="fill-gray-200 text-[10px]">
        {team.name}
      </text>
    </g>
  )
}

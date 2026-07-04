import type { RadialTeam } from '@/lib/bracket/radialGeometry'

const STATE_STYLE = {
  qualified: { stroke: '#c9a484', width: 1.5, opacity: 1, text: '#c9a484' },
  pending: { stroke: '#383530', width: .8, opacity: .65, text: '#4e4e4a' },
  eliminated: { stroke: '#1e1e1b', width: .4, opacity: .2, text: '#242422' },
}

interface BracketSlotProps {
  team: RadialTeam
}

export function BracketSlot({ team }: BracketSlotProps) {
  const style = STATE_STYLE[team.state]
  const radians = ((team.angle - 90) * Math.PI) / 180
  const cosine = Math.cos(radians)
  const sine = Math.sin(radians)
  const labelDistance = 31
  const code = team.name.replace(/[^A-Za-zÀ-ÿ]/g, '').slice(0, 3).toUpperCase()

  return (
    <g transform={`translate(${team.x} ${team.y})`} opacity={style.opacity}>
      <defs><clipPath id={`team-${team.id}`}><circle r="21"/></clipPath></defs>
      <circle r="21" fill="#0d0c0a" stroke={style.stroke} strokeWidth={style.width}/>
      <image href={team.logo} x="-21" y="-21" width="42" height="42" preserveAspectRatio="xMidYMid slice" clipPath={`url(#team-${team.id})`}/>
      <circle r="21" fill="none" stroke={style.stroke} strokeWidth={style.width} opacity=".55"/>
      <text
        x={cosine * labelDistance}
        y={sine * labelDistance}
        textAnchor={cosine > .25 ? 'start' : cosine < -.25 ? 'end' : 'middle'}
        dominantBaseline="middle"
        fill={style.text}
        className="text-[7.5px] font-medium tracking-[.06em]"
      >
        {code}
      </text>
    </g>
  )
}

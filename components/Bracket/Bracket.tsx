'use client'

import type { ApiFixture } from '@/lib/api-football/types'
import { CENTER, RADII, buildRadialBracket } from '@/lib/bracket/radialGeometry'
import { BracketSlot } from './BracketSlot'

const GUIDE_RINGS = [
  { radius: RADII.r32, label: 'HUITIÈMES' },
  { radius: RADII.r16, label: 'QUARTS' },
  { radius: RADII.qf, label: 'DEMIES' },
  { radius: RADII.sf, label: 'FINALE' },
]

interface BracketProps {
  fixtures: ApiFixture[]
}

export function Bracket({ fixtures }: BracketProps) {
  const bracket = buildRadialBracket(fixtures)

  return (
    <svg viewBox="0 0 900 900" className="h-full w-full overflow-visible" role="img" aria-label="Tableau radial de la Coupe du monde 2026">
      <defs>
        <radialGradient id="wc-background"><stop offset="0%" stopColor="#16100a"/><stop offset="55%" stopColor="#0d0c0a"/><stop offset="100%" stopColor="#070706"/></radialGradient>
        <radialGradient id="wc-center-glow"><stop offset="0%" stopColor="#c9a484" stopOpacity=".38"/><stop offset="40%" stopColor="#c9a484" stopOpacity=".08"/><stop offset="100%" stopColor="#c9a484" stopOpacity="0"/></radialGradient>
        <filter id="line-glow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="2.5"/></filter>
        <filter id="center-glow" x="-150%" y="-150%" width="400%" height="400%"><feGaussianBlur stdDeviation="9"/></filter>
      </defs>

      <circle cx={CENTER} cy={CENTER} r="449" fill="url(#wc-background)"/>
      <circle cx={CENTER} cy={CENTER} r="170" fill="url(#wc-center-glow)"/>
      <circle cx={CENTER} cy={CENTER} r="440" fill="none" stroke="#c9a484" strokeOpacity=".05"/>

      {GUIDE_RINGS.map(({ radius, label }) => (
        <g key={label}>
          <circle cx={CENTER} cy={CENTER} r={radius} fill="none" stroke="#171714" strokeWidth=".55"/>
          <text x={CENTER} y={CENTER - radius - 8} textAnchor="middle" className="fill-[#252522] text-[7px] tracking-[.17em]">{label}</text>
        </g>
      ))}

      {bracket.connections.filter(({ state }) => state === 'eliminated').map(({ d }, index) => <path key={`inactive-${index}`} d={d} fill="none" stroke="#181816" strokeWidth=".65" strokeLinecap="round"/>)}
      {bracket.connections.filter(({ state }) => state === 'pending').map(({ d }, index) => <path key={`pending-${index}`} d={d} fill="none" stroke="#2b2b28" strokeWidth=".9" strokeLinecap="round" strokeDasharray="3 4"/>)}
      {bracket.connections.filter(({ state }) => state === 'qualified').map(({ d }, index) => <path key={`glow-${index}`} d={d} fill="none" stroke="#c9a484" strokeWidth="3" strokeLinecap="round" opacity=".14" filter="url(#line-glow)"/>)}
      {bracket.connections.filter(({ state }) => state === 'qualified').map(({ d }, index) => <path key={`active-${index}`} d={d} fill="none" stroke="#c9a484" strokeWidth="1.4" strokeLinecap="round" opacity=".88"/>)}

      {bracket.teams.map((team) => <BracketSlot key={`${team.id}-${team.angle}`} team={team}/>)}

      {bracket.teams.length === 0 && <text x={CENTER} y="720" textAnchor="middle" className="fill-[#c9a484]/60 text-[13px] tracking-[.12em]">TABLEAU EN ATTENTE</text>}

      <circle cx={CENTER} cy={CENTER} r="62" fill="#c9a484" opacity=".1" filter="url(#center-glow)"/>
      <circle cx={CENTER} cy={CENTER} r="54" fill="#0b0904" stroke="#c9a484" strokeWidth=".8"/>
      <circle cx={CENTER} cy={CENTER} r="45" fill="none" stroke="#c9a484" strokeWidth=".3" opacity=".3"/>
      <text x={CENTER} y="446" textAnchor="middle" dominantBaseline="middle" className="fill-[#c9a484] text-[24px]" opacity=".82">★</text>
      <text x={CENTER} y="462" textAnchor="middle" className="fill-[#c9a484] text-[6.5px] tracking-[.26em]" opacity=".45">FINALE</text>
    </svg>
  )
}

import { connectorPath } from '@/lib/bracket/layout'
import type { Point } from '@/lib/bracket/layout'

interface BracketConnectorProps {
  from: Point
  to: Point
  color: string
}

export function BracketConnector({ from, to, color }: BracketConnectorProps) {
  return <path d={connectorPath(from, to)} stroke={color} fill="none" strokeWidth={1.5} />
}

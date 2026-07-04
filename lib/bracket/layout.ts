export interface Point {
  x: number
  y: number
}

const RING_RADII = [400, 300, 200, 100, 60] as const

export function slotPosition(ringIndex: number, slotIndex: number, slotCount: number): Point {
  const radius = RING_RADII[ringIndex]
  const angle = (slotIndex / slotCount) * 2 * Math.PI - Math.PI / 2
  return {
    x: Math.round(radius * Math.cos(angle) * 1000) / 1000,
    y: Math.round(radius * Math.sin(angle) * 1000) / 1000,
  }
}

export function pairSlotForNextRound(slotIndex: number): number {
  return Math.floor(slotIndex / 2)
}

export function connectorPath(from: Point, to: Point): string {
  const midX = (from.x + to.x) / 2
  const midY = (from.y + to.y) / 2
  return `M ${from.x} ${from.y} Q ${midX} ${midY} ${to.x} ${to.y}`
}

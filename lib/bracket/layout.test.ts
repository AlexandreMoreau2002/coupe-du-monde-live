import { describe, expect, it } from 'vitest'

import { connectorPath, pairSlotForNextRound, slotPosition } from './layout'

describe('slotPosition', () => {
  it('places slot 0 of 4 at the top (12 o\'clock)', () => {
    const point = slotPosition(0, 0, 4)
    expect(point.x).toBeCloseTo(0)
    expect(point.y).toBeCloseTo(-400)
  })

  it('places slot 1 of 4 at 3 o\'clock', () => {
    const point = slotPosition(0, 1, 4)
    expect(point.x).toBeCloseTo(400)
    expect(point.y).toBeCloseTo(0)
  })

  it('places the two Final slots close to center, on opposite sides of the trophy', () => {
    const a = slotPosition(4, 0, 2)
    const b = slotPosition(4, 1, 2)
    expect(a.x).toBeCloseTo(0)
    expect(a.y).toBeCloseTo(-60)
    expect(b.x).toBeCloseTo(0)
    expect(b.y).toBeCloseTo(60)
  })
})

describe('pairSlotForNextRound', () => {
  it('pairs consecutive slots into the same next-round slot', () => {
    expect(pairSlotForNextRound(0)).toBe(0)
    expect(pairSlotForNextRound(1)).toBe(0)
    expect(pairSlotForNextRound(2)).toBe(1)
    expect(pairSlotForNextRound(3)).toBe(1)
  })
})

describe('connectorPath', () => {
  it('builds an SVG quadratic-bezier path between two points', () => {
    const path = connectorPath({ x: 0, y: -400 }, { x: 0, y: -300 })
    expect(path).toBe('M 0 -400 Q 0 -350 0 -300')
  })
})

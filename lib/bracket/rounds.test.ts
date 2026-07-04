import { describe, expect, it } from 'vitest'

import { ringIndexForRound, BRACKET_ROUNDS } from './rounds'

describe('ringIndexForRound', () => {
  it('maps Round of 32 to ring 0 (outermost)', () => {
    expect(ringIndexForRound('Round of 32')).toBe(0)
  })

  it('maps Final to the last ring', () => {
    expect(ringIndexForRound('Final')).toBe(BRACKET_ROUNDS.length - 1)
  })

  it('returns null for rounds outside the knockout bracket', () => {
    expect(ringIndexForRound('Group Stage - 1')).toBeNull()
    expect(ringIndexForRound('3rd Place Final')).toBeNull()
  })
})

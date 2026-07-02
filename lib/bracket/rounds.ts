export const BRACKET_ROUNDS = [
  'Round of 32',
  'Round of 16',
  'Quarter-finals',
  'Semi-finals',
  'Final',
] as const

export type BracketRound = (typeof BRACKET_ROUNDS)[number]

export function ringIndexForRound(round: string): number | null {
  const index = BRACKET_ROUNDS.indexOf(round as BracketRound)
  return index === -1 ? null : index
}

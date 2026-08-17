// lib/utils/tokens.ts
// M1 stub — character/token estimation utility, implemented in M2/M3.

/**
 * Rough character-based token estimate. This is a UI display aid only —
 * NOT billing truth. Different models tokenize differently.
 */
export function estimateTokens(text: string): number {
  // Approximate: ~4 characters per token for English prose
  return Math.ceil(text.length / 4);
}

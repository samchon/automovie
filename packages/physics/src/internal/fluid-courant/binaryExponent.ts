/**
 * The binary exponent floor(log2(value)), capped at 1023 because
 * Number.MAX_VALUE rounds to 1024 under log2, where the power would overflow.
 */
export function binaryExponent(value: number): number {
  return Math.min(1023, Math.floor(Math.log2(value)));
}

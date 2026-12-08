/**
 * Whether a binary64 value lies past the largest finite binary32 magnitude,
 * 3.4028234663852886e38, that a GPU vertex attribute can hold.
 */
export function exceedsF32(value: number): boolean {
  return Math.abs(value) > 3.4028234663852886e38;
}

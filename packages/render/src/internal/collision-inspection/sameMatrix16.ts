/** Exact 16-element comparison of two 4x4 column-major transform matrices. */
export function sameMatrix16(
  a: readonly number[],
  b: readonly number[],
): boolean {
  for (let i: number = 0; i < 16; ++i)
    if (a[i] !== b[i]) return false;
  return true;
}

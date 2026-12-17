/** 10. Thumb-on-Black and 11. Five-on-Black on note k. */
export function onBlack(
  f: number,
  k: number,
  black: readonly boolean[],
): number {
  if (!black[k]) return 0;
  const before: boolean | undefined = k > 0 ? black[k - 1] : undefined;
  const after: boolean | undefined = k + 1 < black.length
    ? black[k + 1]
    : undefined;
  if (f === 1)
    return 1 + (before === false ? 2 : 0) + (after === false ? 2 : 0);
  if (f === 5) return (before === false ? 2 : 0) + (after === false ? 2 : 0);
  return 0;
}

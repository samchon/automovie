/**
 * Whether cached sparse morph weights match the live influences for every
 * target in a region layout.
 */
export function sameSparseMorphWeights(
  cached: readonly number[],
  targetCount: number,
  influences: readonly number[],
): boolean {
  if (cached.length !== targetCount) return false;
  for (let i: number = 0; i < targetCount; ++i)
    if (cached[i] !== (influences[i] ?? 0)) return false;
  return true;
}

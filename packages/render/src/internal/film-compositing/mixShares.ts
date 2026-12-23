/**
 * The share each source takes when sources are mixed one after another into the
 * mean of those before it, so that the last mix holds every source at its own
 * weight: `w_k / (w_0 + … + w_k)`.
 *
 * The weights sum to one. The last share is then the last weight itself, and
 * the first is one. A source that follows only zero weights and has none itself
 * takes no share.
 */
export function mixShares(weights: readonly number[]): number[] {
  let total: number = 0;
  return weights.map((weight: number, index: number): number => {
    total += weight;
    if (index === 0) return 1;
    if (index === weights.length - 1) return weight;
    return total === 0 ? 0 : weight / total;
  });
}

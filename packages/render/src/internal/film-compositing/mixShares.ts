/**
 * The share each source takes when sources are mixed one after another into the
 * mean of those before it, so that the last mix holds every source at its own
 * weight: `w_k / (w_0 + ... + w_k)`.
 *
 * The weights of the sources that fill the film sum to one. The last share is
 * then the last weight itself, and the first is one. A source that follows only
 * zero weights and has none itself takes no share.
 *
 * A source with a window covers those under it and leaves their sum as it is, so
 * its weight counts for no other share. The first source has no window.
 */
export function mixShares(
  weights: readonly number[],
  windowed: (index: number) => boolean = (): boolean => false,
): number[] {
  let total: number = 0;
  return weights.map((weight: number, index: number): number => {
    if (!windowed(index)) total += weight;
    if (index === 0) return 1;
    if (index === weights.length - 1) return weight;
    return total === 0 ? 0 : weight / total;
  });
}

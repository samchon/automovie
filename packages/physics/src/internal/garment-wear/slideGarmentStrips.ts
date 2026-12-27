import { AutoMovieGeometryDisjointSetOperations } from "@automovie/geometry";

const { findDisjointSet, joinDisjointSet } = AutoMovieGeometryDisjointSetOperations;

/**
 * Slide pieces round their part until what is sewn together lies nearest to each other.
 *
 * It takes the least sum of squares of all gaps. The pieces that hang together move by
 * nothing on average, so that they stay on the side on which they were placed.
 *
 * @param pairs Two pieces with the way round from the first one's place to the second one's.
 * @returns Way by which each piece moves.
 */
export function slideGarmentStrips(
  count: number,
  pairs: readonly { a: number; b: number; gap: number }[],
): Float64Array {
  const moves: Float64Array = new Float64Array(count);
  const sums: Float64Array = new Float64Array(count);
  const parent: number[] = Array.from({ length: count }, (_, i) => i);
  const joined: Map<number, { other: number; gap: number }[]> = new Map();
  for (const { a, b, gap } of pairs) {
    if (a === b) continue;
    joinDisjointSet(parent, a, b);
    joined.set(a, [...joined.get(a) ?? [], { other: b, gap }]);
    joined.set(b, [...joined.get(b) ?? [], { other: a, gap: -gap }]);
  }
  for (let sweep: number = 0; sweep < SWEEPS; ++sweep)
    for (const [i, all] of joined)
      moves[i] =
        all.reduce((sum, { other, gap }) => sum + moves[other]! + gap, 0) / all.length;
  const sizes: Float64Array = new Float64Array(count);
  for (let i: number = 0; i < count; ++i) {
    const root: number = findDisjointSet(parent, i);
    sums[root]! += moves[i]!;
    ++sizes[root]!;
  }
  return moves.map((move, i) => {
    const root: number = findDisjointSet(parent, i);
    return move - sums[root]! / sizes[root]!;
  });
}

/** Rounds over the pieces, far more than a part has pieces round it. A guess. */
const SWEEPS: number = 64;

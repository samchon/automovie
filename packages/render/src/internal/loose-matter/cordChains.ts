/**
 * Lay the pieces of a cord end to end. A cut cord makes several chains, and a point at
 * which more than two pieces meet ends each of them.
 *
 * @param cells Two point numbers for each piece.
 */
export function cordChains(cells: ArrayLike<number>): readonly ICordChain[] {
  const pieces: Map<number, number[]> = new Map();
  for (let at: number = 0; at < cells.length; ++at)
    pieces.set(cells[at]!, [...(pieces.get(cells[at]!) ?? []), at >> 1]);
  const laid: Set<number> = new Set();
  const chains: ICordChain[] = [];
  function follow(start: number): void {
    for (const first of pieces.get(start)!) {
      if (laid.has(first)) continue;
      const points: number[] = [start];
      let piece: number | undefined = first;
      while (piece !== undefined) {
        laid.add(piece);
        const last: number = points.at(-1)!;
        const next: number = cells[2 * piece] === last
          ? cells[2 * piece + 1]!
          : cells[2 * piece]!;
        points.push(next);
        const onward: readonly number[] = pieces.get(next)!;
        piece =
          onward.length === 2 ? onward.find((one): boolean => !laid.has(one)) : undefined;
      }
      chains.push({
        points,
        closed: points.length > 3 && points.at(-1) === start && pieces.get(start)!.length === 2,
      });
    }
  }
  for (const [point, own] of pieces) if (own.length !== 2) follow(point);
  // What is left has no end.
  for (const point of pieces.keys()) follow(point);
  return chains;
}

/** The points of a cord from one end to the other. A closed one ends with its first point. */
interface ICordChain {
  readonly points: readonly number[];
  readonly closed: boolean;
}

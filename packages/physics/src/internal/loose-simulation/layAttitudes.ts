import type { ILooseCase } from "./ILooseCase";
import { alignTurn } from "./alignTurn";
import { fitTurn } from "./fitTurn";
import { readWay } from "./readWay";
import { turnBetween } from "./turnBetween";
import { turnPieces } from "./turnPieces";

/**
 * Give the pieces of cords attitudes where nobody tells them.
 *
 * A cord starts at the first piece that a link carries. Without one it starts at its first
 * piece, with the turn that fits its whole rest shape best to its places. From there each
 * piece follows its neighbour as if both were rigid and then goes the least turn into its own
 * direction, so none is twisted against the next. The twist that is left finds its balance in
 * the first step, because nothing resists it but the cord itself.
 *
 * @param bases Rest places of all points.
 * @param clamps Attitudes that links give to pieces.
 */
export function layAttitudes(
  one: Pick<ILooseCase, "cords" | "curls" | "pieces">,
  bases: Float64Array,
  places: Float64Array,
  clamps: ReadonlyMap<number, readonly number[]>,
): Float64Array {
  const { cords, curls, pieces } = one;
  const out: Float64Array = Float64Array.from(
    { length: 2 * pieces.length },
    (_, k) => (k % 4 === 3 ? 1 : 0),
  );
  if (curls.length === 0) return out;
  const curled: ReadonlySet<number> = new Set(
    curls.flatMap(({ pieces: own }) => own),
  );
  for (const { first, count, start, pieces: own } of cords) {
    const numbers: readonly number[] = Array.from(
      { length: own },
      (_, k) => start + k,
    );
    if (!numbers.some((piece) => curled.has(piece))) continue;
    const from: number = numbers.find((piece) => clamps.has(piece)) ?? start;
    function wayOf(all: Float64Array, piece: number): readonly number[] {
      return readWay(all, pieces[2 * piece], pieces[2 * piece + 1]).unit;
    }
    const begin: readonly number[] = clamps.get(from)
      ?? fitTurn(bases.subarray(3 * first, 3 * (first + count)), places.subarray(3 * first, 3 * (first + count)), turnBetween(wayOf(bases, from), wayOf(places, from)));
    for (
      const row of
      [numbers.slice(from - start), numbers.slice(0, from - start).reverse()]
    ) {
      let turn: readonly number[] = alignTurn(
        begin,
        wayOf(bases, from),
        wayOf(places, from),
      );
      for (const piece of row) {
        turn = alignTurn(turn, wayOf(bases, piece), wayOf(places, piece));
        out.set(turn, 4 * piece);
      }
    }
  }
  return turnPieces(
    one,
    bases,
    out,
    places,
    new Float64Array(pieces.length / 2),
    clamps,
  );
}

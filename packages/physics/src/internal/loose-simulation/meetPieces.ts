import { separatePieces } from "./separatePieces";

/** Share of the wanted distance at which two pieces count as met. */
const TOUCHES: number = 1 / 1_024;

/**
 * Find when two straight pieces first come as near to each other as they may, while their points
 * go straight from one place to another.
 *
 * No two places of the pieces come nearer to each other than the greatest difference of the ways
 * of their ends. So the pieces are carried on by the part of the way that is surely free, and
 * their distance is read there anew, until it is used up or the way is done. Nothing passes
 * between two readings.
 *
 * @param before Places of all points at the begin, three numbers each.
 * @param after The same at the end.
 * @param first Two points of the first piece.
 * @param second Two points of the second piece.
 * @param near Metres that both keep between their middles.
 * @returns The share of the way at which they meet, or `null` when they do not.
 * @reference Li, Kaufman and Jiang, Codimensional incremental potential contact, ACM TOG 40(4),
 *   2021, section 4.3: additive continuous collision detection, which carries on by a bound of
 *   the way in the same manner.
 */
export function meetPieces(
  before: Float64Array,
  after: Float64Array,
  first: readonly [number, number],
  second: readonly [number, number],
  near: number,
): number | null {
  function placesAt(
    points: readonly [number, number],
    share: number,
  ): readonly (readonly [number, number, number])[] {
    return points.map((point): readonly [number, number, number] => {
      const [x, y, z]: readonly number[] = [0, 1, 2].map(
        (axis) => before[3 * point + axis] + share * (after[3 * point + axis] - before[3 * point + axis]),
      );
      return [x, y, z];
    });
  }
  let most: number = 0;
  for (const a of first)
    for (const b of second) {
      let square: number = 0;
      for (let axis: number = 0; axis < 3; ++axis)
        square +=
          (after[3 * a +
          axis] - before[3 * a +
          axis] - after[3 * b +
          axis] +
          before[3 * b +
          axis]) ** 2;
      most = Math.max(most, square);
    }
  const way: number = Math.sqrt(most);
  let share: number = 0;
  for (;;) {
    const [a, b] = placesAt(first, share);
    const [c, d] = placesAt(second, share);
    const free: number = separatePieces(a, b, c, d) - near;
    if (free < 0 || (share > 0 && free < TOUCHES * near)) return share;
    if (free >= (1 - share) * way) return null;
    share += Math.max(free, TOUCHES * near) / way;
    if (share >= 1) return null;
  }
}

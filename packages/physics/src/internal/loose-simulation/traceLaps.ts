import type { ILooseCase } from "./ILooseCase";
import type { ILooseGrowth } from "./ILooseGrowth";
import type { ILooseLap } from "./ILooseLap";
import type { IMeshChange } from "./IMeshChange";

/**
 * Carry the places at which cords touch over to the pieces of other meshes.
 *
 * A touch goes on in that part of a piece in which it lies. The pieces at both ends that a cut has
 * made lie in each other, so they count as let go and push nothing until they were once apart.
 */
export function traceLaps(
  given: ILooseCase,
  one: ILooseCase,
  laps: readonly ILooseLap[],
  changes: readonly (IMeshChange | null)[],
  { points, weights, pieces }: ILooseGrowth,
): readonly ILooseLap[] {
  const parts: Map<number, number[]> = new Map();
  for (const [piece, from] of pieces.entries())
    parts.set(from, [...(parts.get(from) ?? []), piece]);
  /** Where a point lies along an earlier piece, as a share of that one. */
  function shareOf(point: number, piece: number): number {
    const end: number = given.pieces[2 * piece + 1];
    return [3 * point, 3 * point + 1, 3 * point + 2].reduce(
      (sum, at) => (points[at] === end ? sum + weights[at] : sum),
      0,
    );
  }
  function follow(piece: number, share: number): IFoot {
    const own: readonly number[] = parts.get(piece)!;
    for (const part of own) {
      const [from, to]: readonly number[] = [0, 1].map((end) =>
        shareOf(one.pieces[2 * part + end], piece),
      );
      if (share >= from && share <= to)
        return [part, to > from ? (share - from) / (to - from) : 0];
    }
    return [own[0], share];
  }
  /** Number of an old point among all points. Within its part it is the same as before. */
  function numberOf(point: number): number {
    const matter: number = given.owners[point];
    return one.matters[matter].first + point - given.matters[matter].first;
  }
  const kept: readonly ILooseLap[] = laps.map((lap) => {
    const { a, b, feet } = lap;
    const [other, t]: IFoot = follow(b, feet[1]);
    if (a < given.masses.length)
      return { ...lap, a: numberOf(a), b: other, feet: [0, t] };
    const [own, s]: IFoot = follow(a - given.masses.length, feet[0]);
    return { ...lap, a: one.masses.length + own, b: other, feet: [s, t] };
  });

  const around: Map<number, number[]> = new Map();
  for (const [at, point] of one.pieces.entries())
    around.set(point, [...(around.get(point) ?? []), Math.floor(at / 2)]);
  const lips: readonly ILooseLap[] = changes.flatMap((change, matter) =>
    (change?.copies ?? []).flatMap((ends) => {
      const [own, others]: readonly (readonly number[])[] = ends.map(
        (point) => around.get(one.matters[matter].first + point) ?? [],
      );
      return own.flatMap((a) =>
        others.map(
          (b): ILooseLap => ({
            a: one.masses.length + Math.min(a, b),
            b: Math.max(a, b),
            mark: 2,
            anchor: [0, 0, 0],
            feet: [0, 0],
            sunk: 0,
          }),
        ),
      );
    }),
  );
  return [...kept, ...lips];
}

/** A piece and a share of it. */
type IFoot = readonly [piece: number, share: number];

import type { ILooseCase } from "./ILooseCase";
import type { ILooseCross } from "./ILooseCross";

/**
 * Read what two matters do where they touch, by the material on each side there. Of several points of a side the one
 * with the greatest share tells it.
 *
 * @param points The points of one side, then those of the other.
 * @param shares Their shares, those of the other side below 0.
 * @param own How many of the points are on the one side.
 */
export function crossOf(
  { meshes, matters, owners }: Pick<ILooseCase, "meshes" | "matters" | "owners">,
  cross: ILooseCross,
  points: readonly number[],
  shares: readonly number[],
  own: number,
): ILooseCross {
  const { first, second, runs } = cross;
  if (!runs) return cross;
  function kindOf(from: number, to: number): number {
    let best: number = from;
    for (let k: number = from + 1; k < to; ++k)
      if (Math.abs(shares[k]) > Math.abs(shares[best])) best = k;
    return meshes!.kinds[points[best]];
  }
  const kinds: readonly [number, number] = [
    kindOf(0, own),
    kindOf(own, points.length),
  ];
  // Within one matter both sides are alike, so two materials have one entry whichever comes first.
  const turned: boolean = first === second
    ? kinds[0] > kinds[1]
    : owners[points[0]] !== first;
  const [a, b]: readonly [number, number] = turned
    ? [kinds[1], kinds[0]]
    : kinds;
  return runs[a * matters[second].materials.length + b];
}

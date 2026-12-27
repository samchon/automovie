import type { ILooseRun } from "./ILooseRun";

/**
 * Choose the places where parts of a sheet lean on solids that stand still, and keep them for the next look.
 *
 * A triangle that lies on an edge or on a face touches it in more than one place, and only the nearest is found. Without
 * the others it tips over that one, and the next look finds another. So each pair keeps some places, and each look tells
 * them anew: the plane of an old one would hold the sheet up where the solid has turned away below it.
 *
 * The nearest place goes on with the push and the pull of a kept one that is the same.
 *
 * @param kept The places of each pair. It is written.
 * @param found The nearest place of each pair, before the kept ones of the same pair where these are now.
 * @returns All places that were chosen.
 * @reference [Bullet](https://github.com/bulletphysics/bullet3): a persistent contact manifold of up to four places, whose
 *   gaps are told anew each time
 */
export function keepLeans(
  kept: Map<number, readonly ILooseRun.ILean[]>,
  found: readonly ILooseRun.ILean[],
): readonly ILooseRun.ILean[] {
  const pairs: Map<number, ILooseRun.ILean[]> = new Map();
  for (const lean of found) {
    const own: ILooseRun.ILean[] | undefined = pairs.get(lean.pair);
    if (own) own.push(lean);
    else pairs.set(lean.pair, [lean]);
  }
  const before: ReadonlyMap<number, readonly ILooseRun.ILean[]> = new Map(kept);
  kept.clear();
  for (const [pair, [nearest, ...others]] of pairs) {
    const isSame = ({ shares }: ILooseRun.ILean): boolean =>
      shares.every((share, k) => Math.abs(share - nearest!.shares[k]!) < SAME);
    const same: ILooseRun.ILean | undefined = before.get(pair)?.find(isSame);
    if (same) [nearest!.push, nearest!.pull] = [same.push, same.pull];
    kept.set(pair, [
      nearest!,
      ...others.filter((lean) => !isSame(lean)).sort((a, b) => a.gap - b.gap).slice(0, PLACES - 1),
    ]);
  }
  return [...kept.values()].flat();
}

/** Places of a pair at most. Four hold a flat part on a flat one. */
const PLACES: number = 4;

/** Difference of the shares below which two places of a triangle are one. */
const SAME: number = 1 / 100;

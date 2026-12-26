import type { ILooseRun } from "./ILooseRun";

/**
 * Keep the places where parts of a sheet came near solids that stand still, beside those that are nearest now.
 *
 * A triangle that lies on an edge or on a face touches it in more than one place, and only the nearest is read. Without
 * the others it tips over that one, and the next look finds another. So each pair keeps some places. One is dropped where
 * it went farther than the sheet may go until the next look, up from the solid or along it, since the plane that was read
 * tells nothing there.
 *
 * @param kept The places of each pair from the looks before. It is written.
 * @param found The nearest place of each pair that is near now.
 * @param places Three numbers for each point of the sheet.
 * @param roam Metres that the sheet may go until the next look.
 * @returns All places of all pairs.
 * @reference [Bullet](https://github.com/bulletphysics/bullet3): a persistent contact manifold of up to four places, each
 *   dropped by its gap and its drift
 */
export function keepLeans(
  kept: Map<number, readonly ILooseRun.ILean[]>,
  found: readonly ILooseRun.ILean[],
  places: Float64Array,
  roam: number,
): readonly ILooseRun.ILean[] {
  /** Metres that a place lies farther out than it has to, and that it went along the solid. */
  function measure({ points, shares, up, need, at }: ILooseRun.ILean): readonly [number, number] {
    const place: readonly number[] = [0, 1, 2].map((axis) =>
      points.reduce((sum, point, k) => sum + shares[k]! * places[3 * point + axis]!, 0));
    const [x, y, z]: readonly number[] = place.map((value, axis) => value - at[axis]!);
    const out: number = x! * up[0] + y! * up[1] + z! * up[2];
    return [
      place[0]! * up[0] + place[1]! * up[1] + place[2]! * up[2] - need,
      Math.sqrt(Math.max(0, x! * x! + y! * y! + z! * z! - out * out)),
    ];
  }
  const fresh: Map<number, ILooseRun.ILean> = new Map(found.map((lean) => [lean.pair, lean]));
  for (const pair of new Set([...kept.keys(), ...fresh.keys()])) {
    const nearest: ILooseRun.ILean | undefined = fresh.get(pair);
    const others: readonly ILooseRun.ILean[] = (kept.get(pair) ?? []).flatMap((lean) => {
      const [gap, drift]: readonly [number, number] = measure(lean);
      const same: boolean = nearest !== undefined &&
        lean.points.every((_, k) => Math.abs(lean.shares[k]! - nearest.shares[k]!) < SAME);
      return gap > roam || drift > roam || same ? [] : [{ lean, gap }];
    }).sort((a, b) => a.gap - b.gap).slice(0, PLACES - 1).map(({ lean }) => lean);
    const all: readonly ILooseRun.ILean[] = nearest ? [nearest, ...others] : others;
    if (all.length > 0) kept.set(pair, all);
    else kept.delete(pair);
  }
  return [...kept.values()].flat();
}

/** Places of a pair at most. Four hold a flat part on a flat one. */
const PLACES: number = 4;

/** Difference of the shares below which two places of a triangle are one. */
const SAME: number = 1 / 100;

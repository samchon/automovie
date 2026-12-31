import type { ILooseCross } from "./ILooseCross";
import type { ILooseLever } from "./ILooseLever";
import type { ILoosePierced } from "./ILoosePierced";
import type { ILooseRun } from "./ILooseRun";
import { gatherPush } from "./gatherPush";
import { holdSlip } from "./holdSlip";
import { listPierced } from "./listPierced";
import { listSunken } from "./listSunken";

/**
 * Hold parts back that go through each other against a stated force.
 *
 * The force is shared alike by all places in which both lie in each other at the begin of the step: where an edge of one
 * goes through a triangle of the other, and where a point of one lies inside the volume of the other. There it takes back
 * the way of both against each other as far as it can, as a friction does.
 */
export function resistPasses(
  { one, meshes: { passes, passedCache, sunkenCache }, sweep, from, laps }: ILooseRun,
): void {
  if (passes.size === 0) return;
  const { owners } = one;
  const { places, before } = sweep;
  const all: readonly { readonly own: number; readonly place: ILoosePierced }[] = [
    ...listPierced(one, passes, before, passedCache).map((place) => ({ own: 2, place })),
    ...listSunken(one, passes, before, sunkenCache).map((place) => ({ own: 1, place })),
  ];
  const counts: Map<ILooseCross, number> = new Map();
  for (const { place: { cross } } of all)
    counts.set(cross, (counts.get(cross) ?? 0) + 1);
  for (const { own, place: { cross, points, shares } } of all) {
    sweep.workspace?.work.debit("operations");
    const { rule: { resists, still }, first, second } = cross;
    function read(
      values: Float64Array,
      count: number = points.length,
    ): readonly number[] {
      return [0, 1, 2].map((axis) =>
        points.slice(0, count).reduce(
          (sum, point, k) => sum + shares[k] * values[3 * point + axis],
          0,
        ),
      );
    }
    const turned: boolean = owners[points[0]] !== first;
    const lever: ILooseLever = {
      points,
      shares,
      rigid: -1,
      arm: [0, 0, 0],
      still: still === null || first === second
        ? null
        : turned
          ? still === 0
            ? 1
            : 0
          : still,
    };
    const start: readonly number[] = read(before);
    const { force } = holdSlip(
      sweep,
      lever,
      read(places).map((value, axis) => value - start[axis]),
      resists / counts.get(cross)!,
    );
    const size: number = Math.sqrt(
      force[0] * force[0] + force[1] * force[1] + force[2] * force[2],
    );
    if (size === 0) continue;
    // The sum is that of the second matter.
    const sign: number = turned ? 1 : -1;
    gatherPush(laps, cross, {
      force: force.map((value) => sign * value),
      place: read(places, own),
      normal: force.map((value) => (sign * value) / size),
      approach: read(from.speeds).map((value) => -sign * value),
      depth: 0,
      strikes: false,
    });
  }
}

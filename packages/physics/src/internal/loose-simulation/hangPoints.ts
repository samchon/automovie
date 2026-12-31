import { AutoMovieGeometryMath } from "@automovie/geometry";

import { readPoint } from "../influence/readPoint";
import { turnVector } from "../influence/turnVector";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseHung } from "./ILooseHung";
import type { ILooseLag } from "./ILooseLag";
import { pullPoints } from "./pullPoints";
import { readMover } from "./readMover";
import { readSpeed } from "./readSpeed";
import { readTies } from "./readTies";
import { turnBetween } from "./turnBetween";
import { turnVectorBy } from "./turnVectorBy";

/**
 * Place every point where it would hang at a second if it had no inertia.
 *
 * It lies where its links carry the rest shape. Beyond that it turns about the point that holds it until what was down in the
 * rig points where everything together pulls it: its weight, fields and streams. The stiffer it is the less it turns.
 *
 * @param base Rest places of all points at that second.
 */
export function hangPoints(
  one: ILooseCase,
  lag: ILooseLag,
  base: Float64Array,
  second: number,
  side: "left" | "right",
): ILooseHung {
  const { links, points } = lag;
  const { movers, masses } = one;
  const places: Float64Array = new Float64Array(3 * masses.length);
  const leads: Float64Array = new Float64Array(places.length);
  readTies(one, second, side, places, leads);
  const frames: readonly Float64Array[] = links.map(({ mover, root }) =>
    readMover(movers[mover], root, second, side),
  );
  const downs: readonly (readonly number[])[] = frames.map((frame) =>
    turnVector(frame, { x: 0, y: -1, z: 0 }, 1),
  );
  const pointCount: number = masses.length;
  const carriedCache: Map<number, readonly number[]> = new Map();
  function carry(link: number, point: number): readonly number[] {
    const key: number = link * pointCount + point;
    const hit: readonly number[] | undefined = carriedCache.get(key);
    if (hit !== undefined) return hit;
    const computed: readonly number[] = readPoint(frames[link]!, 0, {
      x: base[3 * point]!,
      y: base[3 * point + 1]!,
      z: base[3 * point + 2]!,
    });
    carriedCache.set(key, computed);
    return computed;
  }
  const carried: Float64Array = places.slice();
  const speeds: Float64Array = new Float64Array(carried.length);
  for (const { point, carriers } of points)
    for (const { link, share } of carriers) {
      const own: readonly number[] = carry(link, point);
      const goes: readonly number[] = readSpeed(frames[link], own);
      for (let axis: number = 0; axis < 3; ++axis) {
        carried[3 * point + axis] += share * own[axis];
        speeds[3 * point + axis] += share * goes[axis];
      }
    }
  const passes: Float64Array | null = one.laws.some(({ law }) => law.type === "fluid")
    ? new Float64Array(carried.length)
    : null;
  const pulls: Float64Array = pullPoints(
    one,
    lag,
    carried,
    speeds,
    second,
    side,
    passes,
  );
  const rates: Float64Array = new Float64Array(points.length);
  for (const [number, { point, carriers, way, firm, rate }] of points.entries()) {
    const [x, y, z]: Float64Array = pulls.subarray(3 * point, 3 * point + 3);
    const pull: number = Math.sqrt(x * x + y * y + z * z);
    const swing: number = way > 0 ? pull / way : 0;
    // What lies where it is held goes along at once.
    rates[number] = way > 0 ? (rate ?? Math.sqrt(swing + firm)) : Infinity;
    const place: number[] = [0, 0, 0];
    for (const { link, seat, share } of carriers) {
      const own: readonly number[] = carry(link, point);
      if (seat === point) {
        for (let axis: number = 0; axis < 3; ++axis)
          place[axis] += share * own[axis];
        continue;
      }
      const from: readonly number[] = carry(link, seat);
      const line: readonly number[] = own.map(
        (value, axis) => value - from[axis],
      );
      const hung: readonly number[] = swing > 0
        ? turnVectorBy(
            partOf(
              turnBetween(downs[link], [x / pull, y / pull, z / pull]),
              swing / (swing + firm),
            ),
            line,
          )
        : line;
      for (let axis: number = 0; axis < 3; ++axis)
        place[axis] += share * (places[3 * seat + axis] + hung[axis]);
    }
    places.set(place, 3 * point);
  }
  return { places, speeds: leads, rates, pulled: { carried, pulls, passes, downs } };
}

/** Take a share of a turn about its axis. */
function partOf(
  [x, y, z, w]: readonly number[],
  share: number,
): readonly number[] {
  const size: number = Math.sqrt(x * x + y * y + z * z);
  if (size === 0) return [0, 0, 0, 1];
  const half: number = share * AutoMovieGeometryMath.atan2(size, w);
  const sine: number = AutoMovieGeometryMath.sin(half) / size;
  return [sine * x, sine * y, sine * z, AutoMovieGeometryMath.cos(half)];
}

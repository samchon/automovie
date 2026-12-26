import {
  AutoMovieGeometryMath,
  AutoMovieGeometryPlanarArea,
} from "@automovie/geometry";
import type { AutoMovieVector2Tuple } from "@automovie/interface";

import type { IRecoveryLevelRegion } from "./IRecoveryLevelRegion";

/**
 * Find the flat pieces that a set of directed border lines encloses.
 *
 * A piece that looks up lies on the left of its border and one that looks down
 * on the right. Lines that meet in a point are followed without crossing.
 *
 * @param edges The border lines, each from one point to the next.
 * @param at The place of a point in the plane.
 */
export function traceRecoveryLevelRegions(
  edges: readonly (readonly [number, number])[],
  at: (point: number) => Readonly<AutoMovieVector2Tuple>,
): IRecoveryLevelRegion[] {
  const outgoing: Map<number, number[]> = new Map();
  for (const [from, to] of edges) {
    const list: number[] | undefined = outgoing.get(from);
    if (list === undefined) outgoing.set(from, [to]);
    else list.push(to);
  }
  function turn(previous: number, point: number, next: number): number {
    const [x, y]: Readonly<AutoMovieVector2Tuple> = at(point);
    const [ax, ay]: Readonly<AutoMovieVector2Tuple> = at(previous),
      [bx, by]: Readonly<AutoMovieVector2Tuple> = at(next);
    const angle: number =
      AutoMovieGeometryMath.atan2(by - y, bx - x) -
      AutoMovieGeometryMath.atan2(ay - y, ax - x);
    return angle <= 0 ? angle + 2 * Math.PI : angle;
  }
  const cycles: ICycle[] = [];
  for (const [start, firsts] of outgoing)
    while (firsts.length > 0) {
      const path: number[] = [start];
      let previous: number | undefined;
      let point: number = start;
      for (;;) {
        const nexts: number[] | undefined = outgoing.get(point);
        if (nexts === undefined || nexts.length === 0) break;
        let best: number = 0;
        if (previous !== undefined)
          for (let i: number = 1; i < nexts.length; i++)
            if (
              turn(previous, point, nexts[i]!) >
              turn(previous, point, nexts[best]!)
            )
              best = i;
        const [next] = nexts.splice(best, 1) as [number];
        previous = point;
        point = next;
        // A point met again closes a border of its own.
        const seen: number = path.indexOf(point);
        if (seen >= 0) {
          const points: number[] = path.splice(seen);
          const area: number = AutoMovieGeometryPlanarArea.measureTuples(
            points.map((p: number): AutoMovieVector2Tuple => [...at(p)]),
          );
          if (points.length > 2 && area !== 0) cycles.push({ points, area });
          path.push(point);
          previous = path[path.length - 2];
          if (path.length === 1 && firsts.length === 0) break;
        } else path.push(point);
      }
    }
  cycles.sort(
    (a: ICycle, b: ICycle): number => Math.abs(b.area) - Math.abs(a.area),
  );
  const parents: number[] = cycles.map((cycle: ICycle, i: number): number => {
    for (let j: number = i - 1; j >= 0; j--)
      if (contains(cycles[j]!, cycle)) return j;
    return -1;
  });
  const depth: number[] = [];
  for (const [i, { area }] of cycles.entries())
    depth.push((parents[i]! < 0 ? 0 : depth[parents[i]!]!) + Math.sign(area));
  return cycles.flatMap(
    ({ points }: ICycle, i: number): IRecoveryLevelRegion[] =>
      depth[i] === 0
        ? []
        : [
            {
              outer: points,
              holes: cycles.flatMap(
                (hole: ICycle, j: number): number[][] => (parents[j] === i
                  ? [hole.points]
                  : []),
              ),
              upward: depth[i]! > 0,
            },
          ],
  );
  function contains(outer: ICycle, inner: ICycle): boolean {
    const own: Set<number> = new Set(outer.points);
    const probe: number | undefined = inner.points.find(
      (p: number): boolean => !own.has(p),
    );
    if (probe === undefined) return false;
    const [x, y]: Readonly<AutoMovieVector2Tuple> = at(probe);
    let inside: boolean = false;
    for (let i: number = 0; i < outer.points.length; i++) {
      const [ax, ay]: Readonly<AutoMovieVector2Tuple> = at(outer.points[i]!),
        [bx, by]: Readonly<AutoMovieVector2Tuple> = at(
          outer.points[(i + 1) % outer.points.length]!,
        );
      if (ay > y !== by > y && x < ax + ((y -
        ay) /
        (by -
        ay)) * (bx -
        ax))
        inside = !inside;
    }
    return inside;
  }
}

interface ICycle {
  points: number[];
  area: number;
}

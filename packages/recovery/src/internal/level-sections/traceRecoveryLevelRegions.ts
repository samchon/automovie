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
  const coordCache: Map<number, Readonly<AutoMovieVector2Tuple>> = new Map();
  function place(point: number): Readonly<AutoMovieVector2Tuple> {
    let coords: Readonly<AutoMovieVector2Tuple> | undefined =
      coordCache.get(point);
    if (coords === undefined) {
      coords = at(point);
      coordCache.set(point, coords);
    }
    return coords;
  }
  const cycles: ICycle[] = [];
  for (const [start, firsts] of outgoing)
    while (firsts.length > 0) {
      const path: number[] = [start];
      const pathIndex: Map<number, number> = new Map([[start, 0]]);
      let previous: number | undefined;
      let point: number = start;
      for (;;) {
        const nexts: number[] | undefined = outgoing.get(point);
        if (nexts === undefined || nexts.length === 0) break;
        let best: number = 0;
        if (previous !== undefined && nexts.length > 1) {
          const [x, y]: Readonly<AutoMovieVector2Tuple> = place(point);
          const [ax, ay]: Readonly<AutoMovieVector2Tuple> = place(previous);
          const incoming: number = AutoMovieGeometryMath.atan2(ay - y, ax - x);
          let bestTurn: number = -Infinity;
          for (let i: number = 0; i < nexts.length; i++) {
            const [bx, by]: Readonly<AutoMovieVector2Tuple> = place(nexts[i]!);
            const raw: number =
              AutoMovieGeometryMath.atan2(by - y, bx - x) - incoming;
            const turned: number = raw <= 0 ? raw + 2 * Math.PI : raw;
            if (turned > bestTurn) {
              bestTurn = turned;
              best = i;
            }
          }
        }
        const [next] = nexts.splice(best, 1) as [number];
        previous = point;
        point = next;
        // A point met again closes a border of its own.
        const seen: number | undefined = pathIndex.get(point);
        if (seen !== undefined) {
          const points: number[] = path.splice(seen);
          for (let i: number = 0; i < points.length; ++i)
            pathIndex.delete(points[i]!);
          const coords: AutoMovieVector2Tuple[] = new Array<AutoMovieVector2Tuple>(
            points.length,
          );
          let minX: number = Infinity;
          let maxX: number = -Infinity;
          let minY: number = Infinity;
          let maxY: number = -Infinity;
          for (let i: number = 0; i < points.length; ++i) {
            const p: Readonly<AutoMovieVector2Tuple> = place(points[i]!);
            const px: number = p[0];
            const py: number = p[1];
            coords[i] = [px, py];
            if (px < minX) minX = px;
            if (px > maxX) maxX = px;
            if (py < minY) minY = py;
            if (py > maxY) maxY = py;
          }
          const area: number = AutoMovieGeometryPlanarArea.measureTuples(coords);
          if (points.length > 2 && area !== 0)
            cycles.push({
              points,
              coords,
              pointSet: new Set(points),
              minX,
              maxX,
              minY,
              maxY,
              area,
            });
          pathIndex.set(point, path.length);
          path.push(point);
          previous = path[path.length - 2];
          if (path.length === 1 && firsts.length === 0) break;
        } else {
          pathIndex.set(point, path.length);
          path.push(point);
        }
      }
    }
  cycles.sort(
    (a: ICycle, b: ICycle): number => Math.abs(b.area) - Math.abs(a.area),
  );
  const parents: number[] = new Array<number>(cycles.length);
  const holesByParent: number[][][] = Array.from(
    { length: cycles.length },
    (): number[][] => [],
  );
  for (let i: number = 0; i < cycles.length; ++i) {
    const cycle: ICycle = cycles[i]!;
    let parent: number = -1;
    for (let j: number = i - 1; j >= 0; j--)
      if (contains(cycles[j]!, cycle)) {
        parent = j;
        break;
      }
    parents[i] = parent;
    if (parent >= 0) holesByParent[parent]!.push(cycle.points);
  }
  const depth: number[] = new Array<number>(cycles.length);
  for (let i: number = 0; i < cycles.length; ++i) {
    const parent: number = parents[i]!;
    depth[i] = (parent < 0 ? 0 : depth[parent]!) + Math.sign(cycles[i]!.area);
  }
  const regions: IRecoveryLevelRegion[] = [];
  for (let i: number = 0; i < cycles.length; ++i)
    if (depth[i] !== 0)
      regions.push({
        outer: cycles[i]!.points,
        holes: holesByParent[i]!,
        upward: depth[i]! > 0,
      });
  return regions;
  function contains(outer: ICycle, inner: ICycle): boolean {
    let probeIndex: number = -1;
    for (let i: number = 0; i < inner.points.length; ++i)
      if (!outer.pointSet.has(inner.points[i]!)) {
        probeIndex = i;
        break;
      }
    if (probeIndex < 0) return false;
    const [x, y]: AutoMovieVector2Tuple = inner.coords[probeIndex]!;
    if (x < outer.minX || x > outer.maxX || y < outer.minY || y > outer.maxY)
      return false;
    let inside: boolean = false;
    const coords: readonly AutoMovieVector2Tuple[] = outer.coords;
    const count: number = coords.length;
    for (let i: number = 0; i < count; i++) {
      const [ax, ay]: AutoMovieVector2Tuple = coords[i]!;
      const [bx, by]: AutoMovieVector2Tuple = coords[(i + 1) % count]!;
      if (ay > y !== by > y && x < ax + ((y - ay) / (by - ay)) * (bx - ax))
        inside = !inside;
    }
    return inside;
  }
}

interface ICycle {
  points: number[];
  coords: AutoMovieVector2Tuple[];
  pointSet: ReadonlySet<number>;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  area: number;
}

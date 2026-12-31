import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IBearing } from "./IBearing";
import { SUPPORT_RESOLUTION } from "./SUPPORT_RESOLUTION";

type Arms = readonly Pick<IBearing, "normal" | "arm" | "pull">[];

/** One projected coplanar hull corner and the outward normal and offset of the following edge. */
interface ISupportHullEdge {
  readonly index: number;
  readonly x: number;
  readonly z: number;
  readonly nx: number;
  readonly nz: number;
  readonly offset: number;
}

/**
 * Project coplanar contact arms along a load direction onto `y = 0` and build their
 * counter-clockwise 2D convex hull edges.
 */
export const SupportHullProjection = {
  project(
    bearings: Arms,
    push: IAutoMovieVector3,
    extent: number,
    tolerance: number,
    order?: readonly number[],
  ): readonly ISupportHullEdge[] | null {
    const n: number = bearings.length;
    const pts: { readonly index: number; readonly x: number; readonly z: number }[] =
      new Array(n);
    for (let i: number = 0; i < n; ++i) {
      const { arm } = bearings[i]!;
      pts[i] = {
        index: i,
        x: arm.x - arm.y * push.x,
        z: arm.z - arm.y * push.z,
      };
    }
    const near: number = Math.min(SUPPORT_RESOLUTION * extent, tolerance / 2);
    const flat: number = SUPPORT_RESOLUTION * extent * extent;
    const turn = (
      o: { readonly x: number; readonly z: number },
      a: { readonly x: number; readonly z: number },
      b: { readonly x: number; readonly z: number },
    ): number => (a.x - o.x) * (b.z - o.z) - (a.z - o.z) * (b.x - o.x);

    // Projection along an eligible load keeps the turn of a plane, so an earlier
    // order is usually the hull again. It is proven before it is used.
    if (order !== undefined) {
      let first: number = 0;
      for (let i: number = 1; i < order.length; ++i) {
        const a = pts[order[i]!]!;
        const b = pts[order[first]!]!;
        if (a.x < b.x || (a.x === b.x && a.z < b.z)) first = i;
      }
      const kept = order.map((_, i) => pts[order[(first + i) % order.length]!]!);
      const corner: ReadonlySet<number> = new Set(order);
      const holds: boolean = kept.every((a, i) => {
        const b = kept[(i + 1) % kept.length]!;
        return (
          turn(a, b, kept[(i + 2) % kept.length]!) > flat &&
          pts.every((p) => corner.has(p.index) || turn(a, p, b) <= flat)
        );
      });
      if (holds) return edgesOf(kept, pts, near);
    }
    const sorted = pts.slice().sort((a, b) => (a.x !== b.x ? a.x - b.x : a.z - b.z));

    const unique: { readonly index: number; readonly x: number; readonly z: number }[] = [];
    for (let i: number = 0; i < n; ++i) {
      const p = sorted[i]!;
      const prev = unique[unique.length - 1];
      if (
        prev !== undefined &&
        AutoMovieGeometryMath.hypot(p.x - prev.x, p.z - prev.z) <= near
      )
        continue;
      unique.push(p);
    }
    if (unique.length < 3) return null;

    const lower: typeof unique = [];
    for (const p of unique) {
      while (
        lower.length >= 2 &&
        turn(lower[lower.length - 2]!, lower[lower.length - 1]!, p) <= flat
      )
        lower.pop();
      lower.push(p);
    }
    const upper: typeof unique = [];
    for (let i: number = unique.length - 1; i >= 0; --i) {
      const p = unique[i]!;
      while (
        upper.length >= 2 &&
        turn(upper[upper.length - 2]!, upper[upper.length - 1]!, p) <= flat
      )
        upper.pop();
      upper.push(p);
    }
    lower.pop();
    upper.pop();
    const hull = lower.concat(upper);
    if (hull.length < 3) return null;
    return edgesOf(hull, pts, near);
  },
} as const;

/** Give each side of a counter-clockwise hull its outward normal and the farthest of all points. */
function edgesOf(
  hull: readonly { readonly index: number; readonly x: number; readonly z: number }[],
  pts: readonly { readonly x: number; readonly z: number }[],
  near: number,
): readonly ISupportHullEdge[] | null {
  const edges: ISupportHullEdge[] = [];
  for (let i: number = 0; i < hull.length; ++i) {
    const a = hull[i]!;
    const b = hull[(i + 1) % hull.length]!;
    const dx: number = b.x - a.x;
    const dz: number = b.z - a.z;
    const len: number = AutoMovieGeometryMath.hypot(dx, dz);
    if (len <= near) return null;
    const nx: number = dz / len;
    const nz: number = -dx / len;
    let offset: number = -Infinity;
    for (let j: number = 0; j < pts.length; ++j) {
      const proj: number = nx * pts[j]!.x + nz * pts[j]!.z;
      if (proj > offset) offset = proj;
    }
    edges.push({ ...a, nx, nz, offset });
  }
  return edges;
}

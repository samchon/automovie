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
    pts.sort((a, b) => (a.x !== b.x ? a.x - b.x : a.z - b.z));

    const near: number = Math.min(SUPPORT_RESOLUTION * extent, tolerance / 2);
    const unique: { readonly index: number; readonly x: number; readonly z: number }[] = [];
    for (let i: number = 0; i < n; ++i) {
      const p = pts[i]!;
      const prev = unique[unique.length - 1];
      if (
        prev !== undefined &&
        AutoMovieGeometryMath.hypot(p.x - prev.x, p.z - prev.z) <= near
      )
        continue;
      unique.push(p);
    }
    if (unique.length < 3) return null;

    const turn = (
      o: { readonly x: number; readonly z: number },
      a: { readonly x: number; readonly z: number },
      b: { readonly x: number; readonly z: number },
    ): number => (a.x - o.x) * (b.z - o.z) - (a.z - o.z) * (b.x - o.x);

    const lower: typeof unique = [];
    for (const p of unique) {
      while (
        lower.length >= 2 &&
        turn(lower[lower.length - 2]!, lower[lower.length - 1]!, p) <=
          SUPPORT_RESOLUTION * extent * extent
      )
        lower.pop();
      lower.push(p);
    }
    const upper: typeof unique = [];
    for (let i: number = unique.length - 1; i >= 0; --i) {
      const p = unique[i]!;
      while (
        upper.length >= 2 &&
        turn(upper[upper.length - 2]!, upper[upper.length - 1]!, p) <=
          SUPPORT_RESOLUTION * extent * extent
      )
        upper.pop();
      upper.push(p);
    }
    lower.pop();
    upper.pop();
    const hull = lower.concat(upper);
    if (hull.length < 3) return null;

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
      for (let j: number = 0; j < n; ++j) {
        const proj: number = nx * pts[j]!.x + nz * pts[j]!.z;
        if (proj > offset) offset = proj;
      }
      edges.push({ ...a, nx, nz, offset });
    }
    return edges;
  },
} as const;

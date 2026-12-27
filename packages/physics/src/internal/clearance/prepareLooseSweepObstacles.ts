import { AutoMovieGeometryTriangleGeometryOperations } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMoviePhysicsBallSweep } from "../../services/AutoMoviePhysicsBallSweep";

/**
 * Faces of each simplicial cell kind: a segment as a degenerate triangle,
 * a triangle face, and the four boundary triangles of a tetrahedron.
 */
const SIDES: Readonly<
  Record<2 | 3 | 4, readonly (readonly [number, number, number])[]>
> = {
  2: [[0, 1, 1]],
  3: [[0, 1, 2]],
  4: [
    [0, 1, 2],
    [0, 1, 3],
    [0, 2, 3],
    [1, 2, 3],
  ],
};

/** All vertex slots of a simplicial cell for broadphase AABB testing. */
const WHOLE: Readonly<Record<2 | 3 | 4, readonly number[]>> = {
  2: [0, 1],
  3: [0, 1, 2],
  4: [0, 1, 2, 3],
};

/**
 * Filter deformable loose-part meshes to cells whose expanded AABB intersects
 * a straight sweep segment, and return per-part signed distance readers from a
 * sphere of radius `ball` metres.
 *
 * Each surviving cell face is measured via exact closest point on triangle
 * (Ericson, *Real-Time Collision Detection*, 2005, ch. 5), returning
 * `Math.sqrt(leastSq) - (ball + part.radius)`.
 */
export function prepareLooseSweepObstacles(
  loose: readonly AutoMoviePhysicsBallSweep.ILooseObstacle[],
  segment: {
    readonly from: IAutoMovieVector3;
    readonly to: IAutoMovieVector3;
    readonly ball: number;
  },
): readonly {
  readonly id: string;
  readonly body?: number;
  readonly distance: (at: IAutoMovieVector3) => number;
}[] {
  const { from, to, ball } = segment;
  const minX: number = Math.min(from.x, to.x);
  const maxX: number = Math.max(from.x, to.x);
  const minY: number = Math.min(from.y, to.y);
  const maxY: number = Math.max(from.y, to.y);
  const minZ: number = Math.min(from.z, to.z);
  const maxZ: number = Math.max(from.z, to.z);
  const segMin: readonly [number, number, number] = [minX, minY, minZ];
  const segMax: readonly [number, number, number] = [maxX, maxY, maxZ];
  const weights: Float64Array = new Float64Array(3);
  const out: {
    readonly id: string;
    readonly body?: number;
    readonly distance: (at: IAutoMovieVector3) => number;
  }[] = [];
  for (const part of loose) {
    const { id, body, corners, radius, points, cells } = part;
    const reach: number = ball + radius;
    const near: number[] = [];
    const beside = (cell: number, asked: readonly number[]): boolean => {
      for (let axis: number = 0; axis < 3; ++axis) {
        let least: number = Infinity;
        let most: number = -Infinity;
        for (let i: number = 0; i < asked.length; ++i) {
          const coord: number = points[3 * cells[cell + asked[i]!]! + axis]!;
          if (coord < least) least = coord;
          if (coord > most) most = coord;
        }
        if (least - reach > segMax[axis]! || most + reach < segMin[axis]!)
          return false;
      }
      return true;
    };
    for (let cell: number = 0; cell < cells.length; cell += corners)
      if (beside(cell, WHOLE[corners]))
        for (const side of SIDES[corners])
          if (corners < 4 || beside(cell, side))
            for (const corner of side) near.push(3 * cells[cell + corner]!);
    if (near.length === 0) continue;
    out.push({
      id,
      ...(body !== undefined && { body }),
      distance: ({ x, y, z }: IAutoMovieVector3): number => {
        let least: number = Infinity;
        for (let i: number = 0; i < near.length; i += 3) {
          const a: number = near[i]!;
          const b: number = near[i + 1]!;
          const c: number = near[i + 2]!;
          const sq: number =
            AutoMovieGeometryTriangleGeometryOperations.closestPointOnTriangle(
              x,
              y,
              z,
              points[a]!,
              points[a + 1]!,
              points[a + 2]!,
              points[b]!,
              points[b + 1]!,
              points[b + 2]!,
              points[c]!,
              points[c + 1]!,
              points[c + 2]!,
              weights,
            );
          if (sq < least) least = sq;
        }
        return Math.sqrt(least) - reach;
      },
    });
  }
  return out;
}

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
    const triCount: number = near.length / 3;
    if (triCount <= 8) {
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
      continue;
    }

    // Build a flat binary AABB tree over the surviving triangles so point-distance
    // queries prune far triangles in O(log T) instead of scanning linearly.
    const triBounds: Float64Array = new Float64Array(6 * triCount);
    const triCentroids: Float64Array = new Float64Array(3 * triCount);
    const order: Int32Array = new Int32Array(triCount);
    for (let t: number = 0; t < triCount; ++t) {
      order[t] = t;
      const a: number = near[3 * t]!;
      const b: number = near[3 * t + 1]!;
      const c: number = near[3 * t + 2]!;
      const ax: number = points[a]!;
      const ay: number = points[a + 1]!;
      const az: number = points[a + 2]!;
      const bx: number = points[b]!;
      const by: number = points[b + 1]!;
      const bz: number = points[b + 2]!;
      const cx: number = points[c]!;
      const cy: number = points[c + 1]!;
      const cz: number = points[c + 2]!;
      const base: number = 6 * t;
      triBounds[base] = Math.min(ax, bx, cx);
      triBounds[base + 1] = Math.min(ay, by, cy);
      triBounds[base + 2] = Math.min(az, bz, cz);
      triBounds[base + 3] = Math.max(ax, bx, cx);
      triBounds[base + 4] = Math.max(ay, by, cy);
      triBounds[base + 5] = Math.max(az, bz, cz);
      triCentroids[3 * t] = (ax + bx + cx) / 3;
      triCentroids[3 * t + 1] = (ay + by + cy) / 3;
      triCentroids[3 * t + 2] = (az + bz + cz) / 3;
    }
    const maxNodes: number = 2 * triCount;
    const nodeBounds: Float64Array = new Float64Array(6 * maxNodes);
    const nodeLeft: Int32Array = new Int32Array(maxNodes);
    const nodeRight: Int32Array = new Int32Array(maxNodes);
    let nodeCount: number = 0;
    const buildNode = (start: number, count: number): number => {
      const node: number = nodeCount++;
      let bMinX: number = Infinity;
      let bMinY: number = Infinity;
      let bMinZ: number = Infinity;
      let bMaxX: number = -Infinity;
      let bMaxY: number = -Infinity;
      let bMaxZ: number = -Infinity;
      let cMinX: number = Infinity;
      let cMinY: number = Infinity;
      let cMinZ: number = Infinity;
      let cMaxX: number = -Infinity;
      let cMaxY: number = -Infinity;
      let cMaxZ: number = -Infinity;
      for (let i: number = start; i < start + count; ++i) {
        const t: number = order[i]!;
        const tb: number = 6 * t;
        if (triBounds[tb]! < bMinX) bMinX = triBounds[tb]!;
        if (triBounds[tb + 1]! < bMinY) bMinY = triBounds[tb + 1]!;
        if (triBounds[tb + 2]! < bMinZ) bMinZ = triBounds[tb + 2]!;
        if (triBounds[tb + 3]! > bMaxX) bMaxX = triBounds[tb + 3]!;
        if (triBounds[tb + 4]! > bMaxY) bMaxY = triBounds[tb + 4]!;
        if (triBounds[tb + 5]! > bMaxZ) bMaxZ = triBounds[tb + 5]!;
        const cx: number = triCentroids[3 * t]!;
        const cy: number = triCentroids[3 * t + 1]!;
        const cz: number = triCentroids[3 * t + 2]!;
        if (cx < cMinX) cMinX = cx;
        if (cy < cMinY) cMinY = cy;
        if (cz < cMinZ) cMinZ = cz;
        if (cx > cMaxX) cMaxX = cx;
        if (cy > cMaxY) cMaxY = cy;
        if (cz > cMaxZ) cMaxZ = cz;
      }
      const nb: number = 6 * node;
      nodeBounds[nb] = bMinX;
      nodeBounds[nb + 1] = bMinY;
      nodeBounds[nb + 2] = bMinZ;
      nodeBounds[nb + 3] = bMaxX;
      nodeBounds[nb + 4] = bMaxY;
      nodeBounds[nb + 5] = bMaxZ;
      if (count <= 4) {
        nodeLeft[node] = ~start;
        nodeRight[node] = count;
        return node;
      }
      const extX: number = cMaxX - cMinX;
      const extY: number = cMaxY - cMinY;
      const extZ: number = cMaxZ - cMinZ;
      const axis: number =
        extX >= extY && extX >= extZ ? 0 : extY >= extZ ? 1 : 2;
      const pivot: number =
        axis === 0
          ? (cMinX + cMaxX) / 2
          : axis === 1
            ? (cMinY + cMaxY) / 2
            : (cMinZ + cMaxZ) / 2;
      let leftEnd: number = start;
      for (let i: number = start; i < start + count; ++i) {
        const t: number = order[i]!;
        if (triCentroids[3 * t + axis]! < pivot) {
          order[i] = order[leftEnd]!;
          order[leftEnd] = t;
          ++leftEnd;
        }
      }
      let leftCount: number = leftEnd - start;
      if (leftCount === 0 || leftCount === count) leftCount = count >> 1;
      nodeLeft[node] = buildNode(start, leftCount);
      nodeRight[node] = buildNode(start + leftCount, count - leftCount);
      return node;
    };
    buildNode(0, triCount);
    const orderedNear: Int32Array = new Int32Array(near.length);
    for (let i: number = 0; i < triCount; ++i) {
      const t: number = order[i]!;
      orderedNear[3 * i] = near[3 * t]!;
      orderedNear[3 * i + 1] = near[3 * t + 1]!;
      orderedNear[3 * i + 2] = near[3 * t + 2]!;
    }
    const stack: Int32Array = new Int32Array(64);
    const boxDistSq = (node: number, x: number, y: number, z: number): number => {
      const nb: number = 6 * node;
      const dx: number =
        x < nodeBounds[nb]!
          ? nodeBounds[nb]! - x
          : x > nodeBounds[nb + 3]!
            ? x - nodeBounds[nb + 3]!
            : 0;
      const dy: number =
        y < nodeBounds[nb + 1]!
          ? nodeBounds[nb + 1]! - y
          : y > nodeBounds[nb + 4]!
            ? y - nodeBounds[nb + 4]!
            : 0;
      const dz: number =
        z < nodeBounds[nb + 2]!
          ? nodeBounds[nb + 2]! - z
          : z > nodeBounds[nb + 5]!
            ? z - nodeBounds[nb + 5]!
            : 0;
      return dx * dx + dy * dy + dz * dz;
    };

    out.push({
      id,
      ...(body !== undefined && { body }),
      distance: ({ x, y, z }: IAutoMovieVector3): number => {
        let least: number = Infinity;
        let top: number = 1;
        stack[0] = 0;
        while (top > 0) {
          const node: number = stack[--top]!;
          if (boxDistSq(node, x, y, z) >= least) continue;
          const left: number = nodeLeft[node]!;
          if (left < 0) {
            const start: number = ~left;
            const end: number = start + nodeRight[node]!;
            for (let i: number = start; i < end; ++i) {
              const a: number = orderedNear[3 * i]!;
              const b: number = orderedNear[3 * i + 1]!;
              const c: number = orderedNear[3 * i + 2]!;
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
            continue;
          }
          const right: number = nodeRight[node]!;
          const dLeft: number = boxDistSq(left, x, y, z);
          const dRight: number = boxDistSq(right, x, y, z);
          if (dLeft <= dRight) {
            if (dRight < least) stack[top++] = right;
            if (dLeft < least) stack[top++] = left;
          } else {
            if (dLeft < least) stack[top++] = left;
            if (dRight < least) stack[top++] = right;
          }
        }
        return Math.sqrt(least) - reach;
      },
    });
  }
  return out;
}

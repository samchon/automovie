import {
  AutoMovieGeometryBinary64Operations as Binary,
  AutoMovieGeometrySeparationOperations as Separation,
  AutoMovieGeometryTriangleGeometryOperations as Triangle,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMoviePhysicsBallSweep } from "../../services/AutoMoviePhysicsBallSweep";

import { lowerSum } from "./lowerSum";
import { prepareTetrahedra } from "./prepareTetrahedra";
import { upperSum } from "./upperSum";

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

type Obstacle = AutoMoviePhysicsBallSweep.ILooseObstacle;
type Distance = (at: IAutoMovieVector3, endTouchLimit?: number) => number;
type Select = (
  low: readonly number[], high: readonly number[], ball: number,
  from: IAutoMovieVector3, to: IAutoMovieVector3,
) => Distance | null;

/** Index the posed cells only when a line first includes their part. */
export function prepareLooseSweepObstacles(
  loose: readonly Obstacle[],
  segment: {
    readonly from: IAutoMovieVector3;
    readonly to: IAutoMovieVector3;
    readonly ball: number;
  },
  prepared: Map<Obstacle, Select> = new Map(),
  line?: AutoMoviePhysicsBallSweep.ILine,
): readonly { readonly id: string; readonly body?: number; readonly distance: Distance }[] {
  const { from, to, ball } = segment;
  const minX: number = Math.min(from.x, to.x);
  const maxX: number = Math.max(from.x, to.x);
  const minY: number = Math.min(from.y, to.y);
  const maxY: number = Math.max(from.y, to.y);
  const minZ: number = Math.min(from.z, to.z);
  const maxZ: number = Math.max(from.z, to.z);
  const segMin: readonly [number, number, number] = [minX, minY, minZ];
  const segMax: readonly [number, number, number] = [maxX, maxY, maxZ];
  const out: { id: string; body?: number; distance: Distance }[] = [];
  for (const part of loose) {
    if (line?.allowed?.has(part.id) || (part.body !== undefined && line?.excluded?.has(part.body)))
      continue;
    let select = prepared.get(part);
    if (select === undefined) {
      select = indexPart(part);
      prepared.set(part, select);
    }
    const distance = select(segMin, segMax, ball, from, to);
    if (distance) out.push({ id: part.id, ...(part.body !== undefined && { body: part.body }), distance });
  }
  return out;
}

/** Bounds stay fixed while the segment, probe radius and exclusions change. */
function indexPart({ corners, points, cells, radius }: Obstacle): Select {
  if (!cells.length) return () => null;
  const volume = corners === 4 ? prepareTetrahedra(points, cells) : undefined;
  const near: number[] = volume?.faces ?? [];
  if (!volume)
    for (let cell = 0; cell < cells.length; cell += corners)
      for (const side of SIDES[corners])
        for (const corner of side) near.push(3 * cells[cell + corner]!);
  if (near.length === 0) return () => null;
  const triCount = near.length / 3;
  const values: number[] = [];
  const grid: bigint[] = [];
  const rounded = { near: 0, far: 0, distance: 0 };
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
  const stack: number[] = [];
  // One immutable pair of radii is common to all lines with this probe.
  let lastBall: number | undefined;
  let lastUnit: number = 0;
  let lastSum: bigint = 0n;
  // The greatest axial gap bounds Euclidean distance without squaring
  // coordinates that can overflow or lose the last bit at a cutoff.
  const boxDistance = (node: number, x: number, y: number, z: number): number => {
    const nb: number = 6 * node;
    return Math.max(0,
      lowerSum(nodeBounds[nb]!, -x), lowerSum(x, -nodeBounds[nb + 3]!),
      lowerSum(nodeBounds[nb + 1]!, -y), lowerSum(y, -nodeBounds[nb + 4]!),
      lowerSum(nodeBounds[nb + 2]!, -z), lowerSum(z, -nodeBounds[nb + 5]!),
    );
  };

  return (low, high, ball, from, to) => {
    const reach: number = upperSum(ball, radius);
    const beside = (bounds: Float64Array, index: number): boolean => {
      const at = 6 * index;
      for (let k = 0; k < 3; ++k)
        if (lowerSum(bounds[at + k]!, -reach) > high[k]! || upperSum(bounds[at + 3 + k]!, reach) < low[k]!) return false;
      return true;
    };
    if (!beside(nodeBounds, 0)) return null;
    if (triCount === 1 && corners === 3 && apartByPlane(points, near, from, to, reach))
      return null;
    if (lastBall !== ball) {
      const radii: bigint[] = Binary.finiteBinary64Grid([1, ball, radius]);
      lastUnit = 1 - radii[0]!.toString(2).length;
      lastSum = radii[1]! + radii[2]!;
      lastBall = ball;
    }
    // A later line may use a different probe before this query is read.
    const unit: number = lastUnit;
    const sum: bigint = lastSum;
    return ({ x, y, z }, endTouchLimit) => {
      const inside: boolean = volume !== undefined &&
        boxDistance(0, x, y, z) === 0 && volume.contains(x, y, z);
      let least: number = Infinity;
      let best: Triangle.IExactTriangleWitness | undefined;
      let top: number = 1;
      stack[0] = 0;
      while (top > 0) {
        const node: number = stack[--top]!;
        if (node !== 0 && !inside && !beside(nodeBounds, node)) continue;
        if (boxDistance(node, x, y, z) >= least) continue;
        const left: number = nodeLeft[node]!;
        if (left < 0) {
          const start: number = ~left;
          const end: number = start + nodeRight[node]!;
          for (let i: number = start; i < end; ++i) {
            const t = order[i]!;
            if (!inside && !beside(triBounds, t)) continue;
            const a = near[3 * t]!;
            const b = near[3 * t + 1]!;
            const c = near[3 * t + 2]!;
            const face = Triangle.exactTriangleWitness(points, a, b, c, x, y, z, values, grid);
            if (best && face.residual * best.denominator >= best.residual * face.denominator)
              continue;
            best = face;
            // The squared distance is residual / (divisor * grid[9]^2).
            // Keep the two radii and the winning projection on one grid.
            const exponent: number = 1 - grid[9]!.toString(2).length;
            const scale: number = Math.min(exponent, unit);
            Separation.roundSeparationGrid({
              grid, scale, denominator: face.divisor, interior: inside,
              squared: (face.residual * face.divisor) << BigInt(2 * (exponent - scale)),
              radius: (sum * face.divisor) << BigInt(unit - scale),
            }, rounded, Infinity);
            least = inside
              ? upperSum(-rounded.near, -lowerSum(ball, radius))
              : upperSum(rounded.far, reach);
          }
          continue;
        }
        const right: number = nodeRight[node]!;
        const dLeft: number = boxDistance(left, x, y, z);
        const dRight: number = boxDistance(right, x, y, z);
        if (dLeft <= dRight) {
          if (dRight < least) stack[top++] = right;
          if (dLeft < least) stack[top++] = left;
        } else {
          if (dLeft < least) stack[top++] = left;
          if (dRight < least) stack[top++] = right;
        }
      }
      if (!best) return Infinity;
      // For adjacent bounds the exact gap is strictly inside both limits.
      if (endTouchLimit !== undefined && rounded.near < 0 && rounded.far > endTouchLimit)
        return 0;
      return rounded.near;
    };
  };
}

/**
 * A linear projection attains its extrema at the segment ends and the three
 * triangle corners. Any finite direction gives a valid separating axis, even
 * when the computed normal is rounded. Defer uncertain cases to the walk.
 */
function apartByPlane(
  points: Float32Array,
  corners: readonly number[],
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  reach: number,
): boolean {
  const a = corners[0]!;
  const b = corners[1]!;
  const c = corners[2]!;
  const ax = points[a]!, ay = points[a + 1]!, az = points[a + 2]!;
  const bx = points[b]!, by = points[b + 1]!, bz = points[b + 2]!;
  const cx = points[c]!, cy = points[c + 1]!, cz = points[c + 2]!;
  const x = (by - ay) * (cz - az) - (bz - az) * (cy - ay);
  const y = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
  const z = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
  const size = Math.sqrt(x * x + y * y + z * z);
  // Cross products can overflow to Infinity on huge coordinates; defer uncertain planes to the walk.
  if (size > 0 && size < Infinity) {
    const p = ax * x + ay * y + az * z;
    const q = bx * x + by * y + bz * z;
    const r = cx * x + cy * y + cz * z;
    const start = from.x * x + from.y * y + from.z * z;
    const end = to.x * x + to.y * y + to.z * z;
    const scale = Math.max(1, reach, Math.abs(ax), Math.abs(ay), Math.abs(az),
      Math.abs(bx), Math.abs(by), Math.abs(bz), Math.abs(cx), Math.abs(cy), Math.abs(cz),
      Math.abs(from.x), Math.abs(from.y), Math.abs(from.z), Math.abs(to.x), Math.abs(to.y), Math.abs(to.z));
    const margin = size * (reach + 64 * Number.EPSILON * scale);
    return Math.min(start, end) - Math.max(p, q, r) > margin ||
      Math.min(p, q, r) - Math.max(start, end) > margin;
  }
  return false;
}

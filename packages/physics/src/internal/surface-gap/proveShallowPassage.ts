import type { AutoMovieGeometrySpatialSearchOperations } from "@automovie/geometry";

import type { AutoMoviePhysicsSurfaceGap } from "../../services/AutoMoviePhysicsSurfaceGap";
import type { ICrossingSlot } from "../surface-crossing/ICrossingSlot";
import type { IGapWay } from "./IGapWay";

/**
 * Prove by one plane that two surfaces sink no deeper into each other than they may.
 *
 * The box of each surface in its own frame bounds its reach along a direction from both sides, so
 * most directions are proven or refused by the boxes. For box-ambiguous directions, unbent shapes
 * descend the surface BVH with extremal box pruning instead of scanning every vertex linearly.
 */
export function proveShallowPassage({
  a,
  b,
  depth,
  tolerance,
}: AutoMoviePhysicsSurfaceGap.ISinking): boolean {
  const one: IGapWay = a as IGapWay;
  const other: IGapWay = b as IGapWay;
  if (
    one.slots[0].shape.stated.indices.length === 0 ||
    other.slots[0].shape.stated.indices.length === 0
  )
    return true;
  if (
    one.slots[0].shape !== one.slots[1].shape ||
    other.slots[0].shape !== other.slots[1].shape
  )
    return false;
  const arcOne: number | null = one.arc();
  if (arcOne === null) return false;
  const arcOther: number | null = other.arc();
  if (arcOther === null) return false;
  const least: number =
    -depth - tolerance + arcOne + one.unsure + arcOther + other.unsure;

  // Pack up to 9 candidate unit directions into flat scratch (zero tuple/array allocations).
  let dirCount: number = 0;
  if (one.unbent) dirCount = appendFrameAxes(one.slots[0].place, dirCount);
  if (other.unbent) dirCount = appendFrameAxes(other.slots[0].place, dirCount);
  DIR_SCRATCH[3 * dirCount] = 1;
  DIR_SCRATCH[3 * dirCount + 1] = 0;
  DIR_SCRATCH[3 * dirCount + 2] = 0;
  ++dirCount;
  DIR_SCRATCH[3 * dirCount] = 0;
  DIR_SCRATCH[3 * dirCount + 1] = 1;
  DIR_SCRATCH[3 * dirCount + 2] = 0;
  ++dirCount;
  DIR_SCRATCH[3 * dirCount] = 0;
  DIR_SCRATCH[3 * dirCount + 1] = 0;
  DIR_SCRATCH[3 * dirCount + 2] = 1;
  ++dirCount;

  // Candidate pairs (direction index, orientation flag 0 = (one, other) | 1 = (other, one))
  // whose box bounds did not already prove or refute the plane.
  let openCount: number = 0;
  for (let d: number = 0; d < dirCount; ++d) {
    const dx: number = DIR_SCRATCH[3 * d]!;
    const dy: number = DIR_SCRATCH[3 * d + 1]!;
    const dz: number = DIR_SCRATCH[3 * d + 2]!;
    for (let swap: number = 0; swap < 2; ++swap) {
      const upper: IGapWay = swap === 0 ? one : other;
      const lower: IGapWay = swap === 0 ? other : one;
      boundLowInto(upper.slots[0], dx, dy, dz, 1, RANGE_A);
      boundLowInto(lower.slots[0], dx, dy, dz, -1, RANGE_B);
      const from0: number = RANGE_A[0]! + RANGE_B[0]!;
      const to0: number = RANGE_A[1]! + RANGE_B[1]!;
      if (to0 < least) continue;
      boundLowInto(upper.slots[1], dx, dy, dz, 1, RANGE_A);
      boundLowInto(lower.slots[1], dx, dy, dz, -1, RANGE_B);
      const from1: number = RANGE_A[0]! + RANGE_B[0]!;
      const to1: number = RANGE_A[1]! + RANGE_B[1]!;
      if (from0 >= least && from1 >= least) return true;
      if (to1 >= least) {
        OPEN_DIRS[openCount] = (d << 1) | swap;
        ++openCount;
      }
    }
  }

  for (let i: number = 0; i < openCount; ++i) {
    const code: number = OPEN_DIRS[i]!;
    const d: number = code >> 1;
    const swap: number = code & 1;
    const dx: number = DIR_SCRATCH[3 * d]!;
    const dy: number = DIR_SCRATCH[3 * d + 1]!;
    const dz: number = DIR_SCRATCH[3 * d + 2]!;
    const upper: IGapWay = swap === 0 ? one : other;
    const lower: IGapWay = swap === 0 ? other : one;
    if (
      measureLow(upper.slots[0], dx, dy, dz, 1) +
        measureLow(lower.slots[0], dx, dy, dz, -1) >=
        least &&
      measureLow(upper.slots[1], dx, dy, dz, 1) +
        measureLow(lower.slots[1], dx, dy, dz, -1) >=
        least
    )
      return true;
  }
  return false;
}

/** Synchronous call-local scratch buffers (proveShallowPassage makes no callbacks). */
const DIR_SCRATCH: Float64Array = new Float64Array(27);
const OPEN_DIRS: Int32Array = new Int32Array(18);
const RANGE_A: Float64Array = new Float64Array(2);
const RANGE_B: Float64Array = new Float64Array(2);
const BVH_STACK: number[] = [];

function appendFrameAxes(place: Float64Array, offset: number): number {
  let count: number = offset;
  for (let at: number = 0; at < 9; at += 3) {
    const x: number = place[at]!;
    const y: number = place[at + 1]!;
    const z: number = place[at + 2]!;
    const length: number = Math.sqrt(x * x + y * y + z * z);
    if (length === 0 || length === Infinity) continue;
    DIR_SCRATCH[3 * count] = x / length;
    DIR_SCRATCH[3 * count + 1] = y / length;
    DIR_SCRATCH[3 * count + 2] = z / length;
    ++count;
  }
  return count;
}

/**
 * Bound the least coordinate of a surface along a direction by its box. The surface touches each
 * side of the box, and the place where it does lies no farther than the side reaches.
 */
function boundLowInto(
  slot: ICrossingSlot,
  x: number,
  y: number,
  z: number,
  sign: 1 | -1,
  out: Float64Array,
): void {
  const { place, extent }: ICrossingSlot = slot;
  const u: number = sign * (x * place[0]! + y * place[1]! + z * place[2]!);
  const v: number = sign * (x * place[3]! + y * place[4]! + z * place[5]!);
  const w: number = sign * (x * place[6]! + y * place[7]! + z * place[8]!);
  const origin: number = sign * (x * place[9]! + y * place[10]! + z * place[11]!);

  const u0: number = u * extent[0]!;
  const u1: number = u * extent[3]!;
  const v0: number = v * extent[1]!;
  const v1: number = v * extent[4]!;
  const w0: number = w * extent[2]!;
  const w1: number = w * extent[5]!;

  const from: number =
    origin + Math.min(u0, u1) + Math.min(v0, v1) + Math.min(w0, w1);
  const high: number =
    origin + Math.max(u0, u1) + Math.max(v0, v1) + Math.max(w0, w1);
  const widest: number = Math.max(
    Math.abs(u1 - u0),
    Math.abs(v1 - v0),
    Math.abs(w1 - w0),
  );
  out[0] = from;
  out[1] = high - widest;
}

/** Minimum dot product of `(u, v, w)` with any corner of BVH node `node`. */
function minBoxDot(
  box: Float64Array,
  node: number,
  u: number,
  v: number,
  w: number,
): number {
  const at: number = 6 * node;
  return (
    u * (u >= 0 ? box[at]! : box[at + 3]!) +
    v * (v >= 0 ? box[at + 1]! : box[at + 4]!) +
    w * (w >= 0 ? box[at + 2]! : box[at + 5]!)
  );
}

/** The least coordinate of a surface along a direction in the world. */
function measureLow(
  slot: ICrossingSlot,
  x: number,
  y: number,
  z: number,
  sign: 1 | -1,
): number {
  const { place, local, shape }: ICrossingSlot = slot;
  const u: number = sign * (x * place[0]! + y * place[1]! + z * place[2]!);
  const v: number = sign * (x * place[3]! + y * place[4]! + z * place[5]!);
  const w: number = sign * (x * place[6]! + y * place[7]! + z * place[8]!);
  const origin: number = sign * (x * place[9]! + y * place[10]! + z * place[11]!);

  const form = shape.form();
  const tree: AutoMovieGeometrySpatialSearchOperations.IRayHierarchy = form.tree;
  // Unbent surfaces share rest-frame BVH bounds: descend nearer child first and prune subtrees >= best.
  if (local === shape.stated.positions && tree.order.length > 0) {
    const { box, leftChild, rightChild, first, span, corner } = tree;
    let low: number = Infinity;
    let top: number = 1;
    BVH_STACK[0] = 0;
    while (top > 0) {
      const node: number = BVH_STACK[--top]!;
      if (minBoxDot(box, node, u, v, w) >= low) continue;
      const left: number = leftChild[node]!;
      if (left < 0) {
        const start: number = first[node]!;
        const end: number = start + span[node]!;
        for (let t: number = start; t < end; ++t) {
          const base: number = 9 * t;
          const d0: number =
            u * corner[base]! + v * corner[base + 1]! + w * corner[base + 2]!;
          if (d0 < low) low = d0;
          const d1: number =
            u * corner[base + 3]! + v * corner[base + 4]! + w * corner[base + 5]!;
          if (d1 < low) low = d1;
          const d2: number =
            u * corner[base + 6]! + v * corner[base + 7]! + w * corner[base + 8]!;
          if (d2 < low) low = d2;
        }
        continue;
      }
      const right: number = rightChild[node]!;
      const dLeft: number = minBoxDot(box, left, u, v, w);
      const dRight: number = minBoxDot(box, right, u, v, w);
      if (dLeft <= dRight) {
        if (dRight < low) BVH_STACK[top++] = right;
        if (dLeft < low) BVH_STACK[top++] = left;
      } else {
        if (dLeft < low) BVH_STACK[top++] = left;
        if (dRight < low) BVH_STACK[top++] = right;
      }
    }
    return low + origin;
  }

  let low: number = Infinity;
  for (const piece of form.pieces) {
    for (let i: number = 0; i < piece.length; ++i) {
      const vertex: number = piece[i]!;
      const dot: number =
        u * local[3 * vertex]! +
        v * local[3 * vertex + 1]! +
        w * local[3 * vertex + 2]!;
      if (dot < low) low = dot;
    }
  }
  return low + origin;
}

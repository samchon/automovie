import { lowerSum } from "../clearance/lowerSum";
import type { IGapSide } from "./IGapSide";
import { boxInGapFrame } from "./boxInGapFrame";
import { lowerGapNorm } from "./lowerGapNorm";
import { prepareTriangleGap } from "./prepareTriangleGap";

/**
 * Bound a pair of surfaces by walking both trees, nearer child first.
 *
 * Project both node boxes into the world. An ill-conditioned inverse cannot
 * then rule out an entire branch. Only a surviving triangle needs its corners
 * placed. The caller charges the placement error of both surfaces.
 *
 * @reference [FCL](https://github.com/flexible-collision-library/fcl): dual tree descent
 * @param least A gap that cannot be certified above this value stops the walk.
 * @param enough A certified lower bound above this value suffices.
 */
export function measureSurfaceGap(
  a: IGapSide,
  b: IGapSide,
  least: number,
  enough: number,
): number | null {
  if (a.tree.order.length === 0 || b.tree.order.length === 0) return Infinity;
  const rootA = new Float64Array(6), rootB = new Float64Array(6);
  boxInGapFrame(a.frame, a.tree.box, 0, rootA);
  boxInGapFrame(b.frame, b.tree.box, 0, rootB);
  const root = distance(rootA, rootB);
  if (root > enough) return root;
  // The corners carry in the order of the box faces, so finite faces leave no corner to overflow.
  if (isUnbounded(rootA) || isUnbounded(rootB)) return null;

  const levels: Float64Array[] = [];
  const local = new Float64Array(6);
  const boxA = new Float64Array(6);
  const boxesB: Float64Array[] = [];
  const cornersA = new Float64Array(9);
  const cornersB: Float64Array[] = [];
  const carriedB: number[] = [];
  let previousB = -1;
  let triangleGap: ReturnType<typeof prepareTriangleGap> | undefined;
  let best: number = Infinity;

  /** Reuse the last B leaf while descending its A partners. */
  function compare(one: number, other: number): boolean {
    const startA = a.tree.first[one]!;
    const endA = startA + a.tree.span[one]!;
    const startB = b.tree.first[other]!;
    const spanB = b.tree.span[other]!;
    if (previousB !== other) {
      for (let j = 0; j < spanB; ++j) {
        let box = boxesB[j];
        if (!box) {
          box = new Float64Array(6);
          boxesB[j] = box;
        }
        boxTriangle(b.tree.corner, 9 * (startB + j), local);
        boxInGapFrame(b.frame, local, 0, box);
      }
      previousB = other;
    }
    for (let i = startA; i < endA; ++i) {
      boxTriangle(a.tree.corner, 9 * i, local);
      boxInGapFrame(a.frame, local, 0, boxA);
      let carried = false;
      for (let j = 0; j < spanB; ++j) {
        const apart = distance(boxA, boxesB[j]!);
        if (apart > enough || apart >= best) {
          best = Math.min(best, apart);
          continue;
        }
        if (!carried) {
          carryTriangle(a.tree.corner, 9 * i, a.frame, cornersA);
          carried = true;
        }
        const k = startB + j;
        let otherCorners = cornersB[j];
        if (!otherCorners) {
          otherCorners = new Float64Array(9);
          cornersB[j] = otherCorners;
        }
        if (carriedB[j] !== k) {
          carryTriangle(b.tree.corner, 9 * k, b.frame, otherCorners);
          carriedB[j] = k;
        }
        triangleGap ??= prepareTriangleGap();
        const gap = triangleGap(cornersA, otherCorners, apart === 0);
        if (gap <= least) return false;
        best = Math.min(best, gap);
      }
    }
    return true;
  }

  function walk(
    one: number, other: number, first: Float64Array, second: Float64Array,
    apart: number, level: number,
  ): boolean {
    if (apart > enough || apart >= best) {
      best = Math.min(best, apart);
      return true;
    }
    const leafA = a.tree.leftChild[one]! < 0;
    const leafB = b.tree.leftChild[other]! < 0;
    if (leafA && leafB) return compare(one, other);
    const openA = leafB || (!leafA && width(first) >= width(second));
    const { tree, frame } = openA ? a : b;
    const node = openA ? one : other;
    const fixed = openA ? second : first;
    const left = tree.leftChild[node]!, right = tree.rightChild[node]!;
    let low = levels[2 * level];
    let high = levels[2 * level + 1];
    if (!low || !high) {
      low = new Float64Array(6);
      high = new Float64Array(6);
      levels[2 * level] = low;
      levels[2 * level + 1] = high;
    }
    boxInGapFrame(frame, tree.box, 6 * left, low);
    boxInGapFrame(frame, tree.box, 6 * right, high);
    const toLeft = distance(low, fixed), toRight = distance(high, fixed);
    const leftFirst = toLeft <= toRight;
    for (let i = 0; i < 2; ++i) {
      const lower = (i === 0) === leftFirst;
      const child = lower ? left : right;
      const box = lower ? low : high;
      const bound = lower ? toLeft : toRight;
      if (!(openA
        ? walk(child, other, box, second, bound, level + 1)
        : walk(one, child, first, box, bound, level + 1))) return false;
    }
    return true;
  }
  return walk(0, 0, rootA, rootB, root, 0) ? best : null;
}

function width(box: Float64Array): number {
  return Math.max(box[3]! - box[0]!, box[4]! - box[1]!, box[5]! - box[2]!);
}

/** Downward axis gaps and a norm allowing for Geometry's three-ulp error. */
function distance(a: Float64Array, b: Float64Array): number {
  const x = Math.max(0, lowerSum(a[0]!, -b[3]!), lowerSum(b[0]!, -a[3]!));
  const y = Math.max(0, lowerSum(a[1]!, -b[4]!), lowerSum(b[1]!, -a[4]!));
  const z = Math.max(0, lowerSum(a[2]!, -b[5]!), lowerSum(b[2]!, -a[5]!));
  return lowerGapNorm(x, y, z);
}

function boxTriangle(corner: Float64Array, at: number, out: Float64Array): void {
  for (let axis: number = 0; axis < 3; ++axis) {
    const x: number = corner[at + axis]!;
    const y: number = corner[at + axis + 3]!;
    const z: number = corner[at + axis + 6]!;
    out[axis] = Math.min(x, y, z);
    out[axis + 3] = Math.max(x, y, z);
  }
}

/** Carry three corners into the world. */
function carryTriangle(
  corner: Float64Array,
  at: number,
  frame: Float64Array,
  out: Float64Array,
): void {
  for (let i: number = 0; i < 9; i += 3)
    for (let axis: number = 0; axis < 3; ++axis)
      out[i + axis] =
        frame[9 + axis]! +
        frame[axis]! * corner[at + i]! +
        frame[3 + axis]! * corner[at + i + 1]! +
        frame[6 + axis]! * corner[at + i + 2]!;
}

function isUnbounded(box: Float64Array): boolean {
  return box.includes(Infinity) || box.includes(-Infinity);
}

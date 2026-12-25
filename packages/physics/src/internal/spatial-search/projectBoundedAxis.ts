import type { ISweptBoundedItem } from "./ISweptBoundedItem";
import type { ISweptProjectedItem } from "./ISweptProjectedItem";

/**
 * Choose the axis whose conservative lower bounds spread widest (keeping `x`
 * on a tie), matching FCL `SSaPCollisionManager::selectOptimalAxis`, and project one or two collections onto that axis
 * sorted deterministically by `(low, key)`.
 *
 * @reference [FCL](https://github.com/flexible-collision-library/fcl): the choice of
 * the sweep's axis
 */
export function projectBoundedAxis<T extends ISweptBoundedItem>(
  first: readonly T[],
  second?: readonly T[],
): {
  readonly first: ISweptProjectedItem<T>[];
  readonly second?: ISweptProjectedItem<T>[];
} {
  let lowX: number = Infinity;
  let highX: number = -Infinity;
  let lowY: number = Infinity;
  let highY: number = -Infinity;
  let lowZ: number = Infinity;
  let highZ: number = -Infinity;
  function scan(items: readonly T[]): void {
    for (let i: number = 0; i < items.length; ++i) {
      const item: T = items[i]!;
      const min = item.bounds.min;
      const margin: number = item.margin;
      const x: number = lowBound(min.x, margin);
      const y: number = lowBound(min.y, margin);
      const z: number = lowBound(min.z, margin);
      if (x < lowX) lowX = x;
      if (x > highX) highX = x;
      if (y < lowY) lowY = y;
      if (y > highY) highY = y;
      if (z < lowZ) lowZ = z;
      if (z > highZ) highZ = z;
    }
  }
  scan(first);
  if (second !== undefined) scan(second);
  const spreadX: number = highX - lowX;
  const spreadY: number = highY - lowY;
  const spreadZ: number = highZ - lowZ;
  const axis: SweepAxis = spreadY > spreadX && spreadY > spreadZ
    ? "y"
    : spreadZ > spreadY && spreadZ > spreadX
      ? "z"
      : "x";
  function project(items: readonly T[]): ISweptProjectedItem<T>[] {
    const projected: ISweptProjectedItem<T>[] = items.map(
      (item: T): ISweptProjectedItem<T> => ({
        item,
        low: lowBound(item.bounds.min[axis], item.margin),
        high: highBound(item.bounds.max[axis], item.margin),
      }),
    );
    projected.sort(
      (a: ISweptProjectedItem<T>, b: ISweptProjectedItem<T>): number =>
        (a.low < b.low ? -1 : a.low > b.low ? 1 : 0) ||
        orderSweepKey(a.item.key, b.item.key),
    );
    return projected;
  }
  return second === undefined
    ? { first: project(first) }
    : { first: project(first), second: project(second) };
}

type SweepAxis = "x" | "y" | "z";

function orderSweepKey(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/**
 * Conservative lower bound for `coord - margin` in binary64, guaranteeing
 * `lowBound(b.min, b.margin) > highBound(a.max, a.margin)` implies
 * `b.min > a.max + a.margin + b.margin` even under asymmetric margins.
 */
function lowBound(coord: number, margin: number): number {
  return coord - margin - 2 * Number.EPSILON * (Math.abs(coord) + margin);
}

/** Conservative upper bound for `coord + margin` in binary64. */
function highBound(coord: number, margin: number): number {
  return coord + margin + 2 * Number.EPSILON * (Math.abs(coord) + margin);
}

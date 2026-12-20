/**
 * Prepare a sort-and-sweep broad phase over a fixed number of boxes.
 *
 * Each sweep sorts the boxes by their least coordinate on the axis whose
 * least coordinates spread widest, then visits each box's later boxes that
 * start at or before its greatest coordinate there, and reports each two
 * whose other two extents also overlap, bounds included. This is FCL's
 * `SSaPCollisionManager::collide` with its `selectOptimalAxis`, which
 * compares the spread of the least coordinates and keeps x on a tie.
 *
 * The first sweep along an axis sorts its order by comparison, least
 * coordinate first and ties by index, as FCL's
 * `SSaPCollisionManager::setup` sorts each axis with `std::sort`, so a cold
 * start costs O(n log n). Later sweeps along that axis keep its order, and
 * insertion swaps restore it, as Bullet's `btAxisSweep3Internal::sortMinDown`
 * does, so boxes that move little between sweeps sort in about linear time.
 * Boxes that jump far, or a return to an axis whose order is stale from long
 * ago, cost up to n² / 2 swaps in that sweep, as Bullet's do. Both sorts
 * order ties by index, so the pairs and their order never depend on which
 * sort ran.
 *
 * Each sweep reads the boxes of one sample alone, so its pairs are exact for
 * that sample, which suits a caller that measures contact only at sample
 * times. A caller that needs the pairs to persist between samples keeps them
 * incrementally instead, as FCL's `SaPCollisionManager::update_` does
 * (`broadphase_SaP-inl.h`).
 *
 * Per sweep: one scan of the least coordinates, one sort of the chosen axis'
 * order, by comparison on its first sweep and by insertion after, and one
 * visit per box and per later box starting within its extent on that axis.
 * Preparation: the three orders.
 *
 * @param count The number of boxes.
 * @returns The sweep of one set of boxes, six numbers a box (the least x, y
 *   and z, then the greatest), calling `meet` once for each two that overlap
 *   with the lesser index first.
 * @see https://github.com/flexible-collision-library/fcl/blob/ae86ecde788086110f8a4cea54ae1949df8a21d3/include/fcl/broadphase/broadphase_SSaP-inl.h#L411-L486
 * @see https://github.com/flexible-collision-library/fcl/blob/ae86ecde788086110f8a4cea54ae1949df8a21d3/include/fcl/broadphase/broadphase_SSaP-inl.h#L165-L176
 * @see https://github.com/bulletphysics/bullet3/blob/d3afe76132fc76b0f9b2359cbaef47a3766e7fbb/src/BulletCollision/BroadphaseCollision/btAxisSweep3Internal.h#L752-L800
 */
export function prepareSweepAndPrune(
  count: number,
): (bounds: Float64Array, meet: (one: number, other: number) => void) => void {
  const orders: readonly Int32Array[] = [0, 1, 2].map((): Int32Array =>
    Int32Array.from({ length: count }, (_: unknown, i: number): number => i),
  );
  const swept: boolean[] = [false, false, false];
  return (
    bounds: Float64Array,
    meet: (one: number, other: number) => void,
  ): void => {
    if (count < 2) return;
    // FCL compares the spread of the sorted least coordinates, last less
    // first, which is the greatest less the least of them.
    let lowX: number = bounds[0]!;
    let highX: number = lowX;
    let lowY: number = bounds[1]!;
    let highY: number = lowY;
    let lowZ: number = bounds[2]!;
    let highZ: number = lowZ;
    for (let i: number = 1; i < count; ++i) {
      const x: number = bounds[i * 6]!;
      const y: number = bounds[i * 6 + 1]!;
      const z: number = bounds[i * 6 + 2]!;
      if (x < lowX) lowX = x;
      else if (x > highX) highX = x;
      if (y < lowY) lowY = y;
      else if (y > highY) highY = y;
      if (z < lowZ) lowZ = z;
      else if (z > highZ) highZ = z;
    }
    const spreadX: number = highX - lowX;
    const spreadY: number = highY - lowY;
    const spreadZ: number = highZ - lowZ;
    const axis: number =
      spreadY > spreadX && spreadY > spreadZ
        ? 1
        : spreadZ > spreadY && spreadZ > spreadX
          ? 2
          : 0;
    const second: number = axis === 2 ? 0 : axis + 1;
    const third: number = second === 2 ? 0 : second + 1;
    const order: Int32Array = orders[axis]!;
    if (!swept[axis]) {
      swept[axis] = true;
      order.sort((p: number, q: number): number => {
        const low: number = bounds[p * 6 + axis]!;
        const other: number = bounds[q * 6 + axis]!;
        return low < other ? -1 : low > other ? 1 : p - q;
      });
    } else
      for (let i: number = 1; i < count; ++i) {
        const p: number = order[i]!;
        const low: number = bounds[p * 6 + axis]!;
        let j: number = i - 1;
        for (; j >= 0; --j) {
          const previous: number = order[j]!;
          const other: number = bounds[previous * 6 + axis]!;
          if (other < low || (other === low && previous < p)) break;
          order[j + 1] = previous;
        }
        order[j + 1] = p;
      }
    for (let i: number = 0; i < count; ++i) {
      const p: number = order[i]!;
      const a: number = p * 6;
      const end: number = bounds[a + 3 + axis]!;
      for (let j: number = i + 1; j < count; ++j) {
        const q: number = order[j]!;
        const b: number = q * 6;
        // Every later box starts at least this far along the axis.
        if (bounds[b + axis]! > end) break;
        if (
          bounds[a + second]! <= bounds[b + 3 + second]! &&
          bounds[b + second]! <= bounds[a + 3 + second]! &&
          bounds[a + third]! <= bounds[b + 3 + third]! &&
          bounds[b + third]! <= bounds[a + 3 + third]!
        )
          meet(p < q ? p : q, p < q ? q : p);
      }
    }
  };
}

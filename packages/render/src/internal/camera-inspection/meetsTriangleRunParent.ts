/**
 * Whether a ray can meet a merged parent box of triangle runs, by its three
 * slabs.
 *
 * Unlike a leaf box, a merged parent `[low, high]` can hide a narrower child
 * whose `|cLow| + |cHigh|` exceeds `|low| + |high|` (for example joining
 * `[-100, -99]` with `[0, 0]`). Bounding the coordinate slack by twice the
 * larger absolute parent endpoint per axis dominates every contained leaf box,
 * and nonfinite or indeterminate operands stay live.
 */
export function meetsTriangleRunParent(
  boxes: ArrayLike<number>,
  at: number,
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
): boolean {
  let enter: number = 0;
  let leave: number = Infinity;
  for (let axis: number = 0; axis < 3; ++axis) {
    const low: number = boxes[at + axis]!;
    const high: number = boxes[at + axis + 3]!;
    const from: number = axis === 0 ? ox : axis === 1 ? oy : oz;
    const along: number = axis === 0 ? dx : axis === 1 ? dy : dz;
    const extent: number = Math.max(Math.abs(low), Math.abs(high));
    const slack: number = 1e-12 * (2 * extent + Math.abs(from));
    if (slack - slack !== 0 || !(low <= high) || along - along !== 0)
      return true;
    if (along === 0) {
      if (from < low - slack || from > high + slack) return false;
      continue;
    }
    const near: number =
      ((along > 0 ? low - slack : high + slack) - from) / along;
    const far: number =
      ((along > 0 ? high + slack : low - slack) - from) / along;
    if (Object.is(near, NaN) || Object.is(far, NaN)) return true;
    if (near > enter) enter = near;
    if (far < leave) leave = far;
  }
  const margin: number = enter === Infinity ? 0 : 1e-12 * Math.abs(enter);
  return !(leave < enter - margin);
}

/**
 * Merge triangle-run boxes into two contiguous half-boxes (`12` binary64
 * numbers, 96 bytes) in original run order, propagating `NaN` extrema so
 * indeterminate runs remain live.
 *
 * @returns Null when fewer than four runs exist, where parent tests add no
 *   saving over leaf tests.
 */
export function mergeTriangleRunHalves(
  runs: Float64Array,
): Float64Array | null {
  const runCount: number = runs.length / 6;
  if (runCount < 4) return null;
  const midRun: number = runCount >>> 1;
  const halves: Float64Array = new Float64Array(12);
  mergeRange(runs, 0, midRun, halves, 0);
  mergeRange(runs, midRun, runCount, halves, 6);
  return halves;
}

function mergeRange(
  runs: Float64Array,
  fromRun: number,
  toRun: number,
  out: Float64Array,
  dst: number,
): void {
  const first: number = fromRun * 6;
  let minX: number = runs[first]!;
  let minY: number = runs[first + 1]!;
  let minZ: number = runs[first + 2]!;
  let maxX: number = runs[first + 3]!;
  let maxY: number = runs[first + 4]!;
  let maxZ: number = runs[first + 5]!;
  for (let run: number = fromRun + 1; run < toRun; ++run) {
    const at: number = run * 6;
    const x0: number = runs[at]!;
    const y0: number = runs[at + 1]!;
    const z0: number = runs[at + 2]!;
    const x1: number = runs[at + 3]!;
    const y1: number = runs[at + 4]!;
    const z1: number = runs[at + 5]!;
    if (x0 < minX || Object.is(x0, NaN)) minX = x0;
    if (y0 < minY || Object.is(y0, NaN)) minY = y0;
    if (z0 < minZ || Object.is(z0, NaN)) minZ = z0;
    if (x1 > maxX || Object.is(x1, NaN)) maxX = x1;
    if (y1 > maxY || Object.is(y1, NaN)) maxY = y1;
    if (z1 > maxZ || Object.is(z1, NaN)) maxZ = z1;
  }
  out[dst] = minX;
  out[dst + 1] = minY;
  out[dst + 2] = minZ;
  out[dst + 3] = maxX;
  out[dst + 4] = maxY;
  out[dst + 5] = maxZ;
}

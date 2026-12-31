/**
 * The frame of a part that stands in a frame which itself stands in another one, or `null` where
 * an entry overflows.
 */
export function joinGapFrames(
  outer: ArrayLike<number>,
  inner: ArrayLike<number>,
  out: Float64Array = new Float64Array(12),
): Float64Array | null {
  for (let from: number = 0; from < 12; from += 3)
    for (let axis: number = 0; axis < 3; ++axis) {
      const x: number = outer[axis]! * inner[from]!;
      const y: number = outer[3 + axis]! * inner[from + 1]!;
      const z: number = outer[6 + axis]! * inner[from + 2]!;
      const origin: number = from === 9 ? outer[9 + axis]! : 0;
      // Reject overflowing products before combining opposite infinities.
      if (Math.abs(x) + Math.abs(y) + Math.abs(z) + Math.abs(origin) === Infinity) return null;
      out[from + axis] = x + y + z + origin;
    }
  return out;
}

/** The frame of a part that stands in a frame which itself stands in another one. */
export function joinGapFrames(
  outer: ArrayLike<number>,
  inner: ArrayLike<number>,
): Float64Array {
  const out: Float64Array = new Float64Array(12);
  for (let from: number = 0; from < 12; from += 3)
    for (let axis: number = 0; axis < 3; ++axis)
      out[from + axis] =
        outer[axis]! * inner[from]! +
        outer[3 + axis]! * inner[from + 1]! +
        outer[6 + axis]! * inner[from + 2]! +
        (from === 9 ? outer[9 + axis]! : 0);
  return out;
}

/**
 * Write the box that holds a box of another frame.
 *
 * @reference J. Arvo, "Transforming axis-aligned bounding boxes", Graphics Gems, 1990
 *
 * @param frame Takes the frame of the box into the wanted one.
 * @param box Least and greatest corner, six numbers.
 * @param at Where they begin in `box`.
 */
export function boxInGapFrame(
  frame: Float64Array,
  box: Float64Array,
  at: number,
  out: Float64Array,
  outOffset: number = 0,
): void {
  for (let axis: number = 0; axis < 3; ++axis) {
    let low: number = frame[9 + axis]!;
    let high: number = low;
    for (let from: number = 0; from < 3; ++from) {
      const share: number = frame[3 * from + axis]!;
      const one: number = share * box[at + from]!;
      const other: number = share * box[at + from + 3]!;
      if (one < other) {
        low += one;
        high += other;
      } else {
        low += other;
        high += one;
      }
    }
    out[outOffset + axis] = low;
    out[outOffset + axis + 3] = high;
  }
}

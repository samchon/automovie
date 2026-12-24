/** Turn a vector out of world axes into those of a frame. */
export function turnInto(
  frame: Float64Array,
  at: number,
  x: number,
  y: number,
  z: number,
): [number, number, number] {
  return [
    frame[at + 3] * x + frame[at + 6] * y + frame[at + 9] * z,
    frame[at + 4] * x + frame[at + 7] * y + frame[at + 10] * z,
    frame[at + 5] * x + frame[at + 8] * y + frame[at + 11] * z,
  ];
}

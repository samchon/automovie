/** Read the speed of a place that a frame in motion carries. */
export function readSpeed(
  frame: Float64Array,
  place: ArrayLike<number>,
): readonly [number, number, number] {
  const x: number = place[0] - frame[0];
  const y: number = place[1] - frame[1];
  const z: number = place[2] - frame[2];
  return [
    frame[12] + frame[16] * z - frame[17] * y,
    frame[13] + frame[17] * x - frame[15] * z,
    frame[14] + frame[15] * y - frame[16] * x,
  ];
}

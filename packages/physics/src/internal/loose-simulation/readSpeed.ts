/** Read the speed of a place that a frame in motion carries. */
export function readSpeed(
  frame: Float64Array,
  place: ArrayLike<number>,
): readonly [number, number, number] {
  const [x, y, z]: readonly number[] = [0, 1, 2].map(
    (axis) => place[axis] - frame[axis],
  );
  return [
    frame[12] + frame[16] * z - frame[17] * y,
    frame[13] + frame[17] * x - frame[15] * z,
    frame[14] + frame[15] * y - frame[16] * x,
  ];
}

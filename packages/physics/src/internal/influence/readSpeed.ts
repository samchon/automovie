/** Read the speed in world axes at which a frame takes a place along. */
export function readSpeed(
  frame: Float64Array,
  [x, y, z]: readonly number[],
): [number, number, number] {
  const [dx, dy, dz]: readonly number[] = [
    x - frame[0],
    y - frame[1],
    z - frame[2],
  ];
  return [
    frame[12] + frame[16] * dz - frame[17] * dy,
    frame[13] + frame[17] * dx - frame[15] * dz,
    frame[14] + frame[15] * dy - frame[16] * dx,
  ];
}

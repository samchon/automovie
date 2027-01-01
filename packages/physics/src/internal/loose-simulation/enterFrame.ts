/** Write places and speeds of the world as those that a frame in motion sees. */
export function enterFrame(
  frame: Float64Array,
  places: Float64Array,
  speeds: Float64Array,
): void {
  const wx = frame[15];
  const wy = frame[16];
  const wz = frame[17];
  for (let at: number = 0; at < places.length; at += 3) {
    const x = places[at] - frame[0];
    const y = places[at + 1] - frame[1];
    const z = places[at + 2] - frame[2];
    const u: number = speeds[at] - frame[12] - (wy * z - wz * y);
    const v: number = speeds[at + 1] - frame[13] - (wz * x - wx * z);
    const w: number = speeds[at + 2] - frame[14] - (wx * y - wy * x);
    for (let axis: number = 0; axis < 3; ++axis) {
      places[at +
        axis] =
        frame[3 +
        axis] * x + frame[6 +
        axis] * y + frame[9 +
        axis] * z;
      speeds[at +
        axis] =
        frame[3 +
        axis] * u + frame[6 +
        axis] * v + frame[9 +
        axis] * w;
    }
  }
}

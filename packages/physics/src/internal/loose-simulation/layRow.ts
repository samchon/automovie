/**
 * Give the place and the attitude of a state with their rates, as a cubic takes them.
 *
 * @param state Place, attitude and both speeds, thirteen numbers.
 * @param sign Side of the quaternion. Both are one attitude, and a curve stays on one of them.
 * @returns Seven values and their seven rates.
 */
export function layRow(
  state: Float64Array,
  sign: 1 | -1,
  out: Float64Array = new Float64Array(14),
): Float64Array {
  const x = sign * state[3], y = sign * state[4], z = sign * state[5], w = sign * state[6];
  const a = state[10], b = state[11], c = state[12];
  out[0] = state[0];
  out[1] = state[1];
  out[2] = state[2];
  out[3] = x;
  out[4] = y;
  out[5] = z;
  out[6] = w;
  out[7] = state[7];
  out[8] = state[8];
  out[9] = state[9];
  out[10] = (a * w + b * z - c * y) / 2;
  out[11] = (b * w + c * x - a * z) / 2;
  out[12] = (c * w + a * y - b * x) / 2;
  out[13] = -(a * x + b * y + c * z) / 2;
  return out;
}

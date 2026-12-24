import { FRAME } from "../influence/FRAME";

/** Write a frame that stands in the axes of its carrier. */
export function createUpright(): Float64Array {
  const out: Float64Array = new Float64Array(FRAME);
  for (const at of [3, 7, 11]) out[at] = 1;
  return out;
}

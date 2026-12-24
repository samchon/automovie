import { writeAttitude } from "./writeAttitude";

/** Write the thirteen numbers of the state of a root as a frame in motion. */
export function writeRootFrame(
  state: Float64Array,
  out: Float64Array,
  at: number,
): void {
  for (let k: number = 0; k < 3; ++k) {
    out[at + k] = state[k];
    out[at + 12 + k] = state[7 + k];
    out[at + 15 + k] = state[10 + k];
  }
  writeAttitude(state[3], state[4], state[5], state[6], out, at + 3);
}

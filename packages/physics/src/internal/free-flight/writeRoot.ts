import { writeAttitude } from "../influence/writeAttitude";
import type { IFlightBody } from "./IFlightBody";
import { STATE } from "./STATE";

/**
 * Move a state from the centre of mass to the root, or back.
 *
 * @param side 1 from the centre of mass to the root, -1 back.
 */
export function writeRoot(
  body: IFlightBody,
  second: number,
  state: Float64Array,
  side: 1 | -1,
): Float64Array {
  const shape: Float64Array = new Float64Array(15);
  const turn: Float64Array = new Float64Array(9);
  body.read(second, shape);
  writeAttitude(state[3], state[4], state[5], state[6], turn, 0);
  const x: number = turn[0] * shape[0] +
    turn[1] * shape[1] +
    turn[2] * shape[2];
  const y: number = turn[3] * shape[0] +
    turn[4] * shape[1] +
    turn[5] * shape[2];
  const z: number = turn[6] * shape[0] +
    turn[7] * shape[1] +
    turn[8] * shape[2];
  const dx: number = turn[0] * shape[3] +
    turn[1] * shape[4] +
    turn[2] * shape[5];
  const dy: number = turn[3] * shape[3] +
    turn[4] * shape[4] +
    turn[5] * shape[5];
  const dz: number = turn[6] * shape[3] +
    turn[7] * shape[4] +
    turn[8] * shape[5];
  const a: number = state[10];
  const b: number = state[11];
  const c: number = state[12];
  const out: Float64Array = new Float64Array(STATE);
  out.set(state);
  out[0] -= side * x;
  out[1] -= side * y;
  out[2] -= side * z;
  out[7] -= side * (dx + b * z - c * y);
  out[8] -= side * (dy + c * x - a * z);
  out[9] -= side * (dz + a * y - b * x);
  return out;
}

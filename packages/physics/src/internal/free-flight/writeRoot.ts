import { writeAttitude } from "../influence/writeAttitude";
import type { IFlightBody } from "./IFlightBody";
import { STATE } from "./STATE";

/**
 * Move a state from the centre of mass to the root, or back, writing into caller-provided buffers.
 *
 * When `readShape` is false, `shape` already holds the constant 15-float body shape for this span.
 */
export function writeRootInto(
  body: IFlightBody,
  second: number,
  state: Float64Array,
  side: 1 | -1,
  shape: Float64Array,
  turn: Float64Array,
  out: Float64Array,
  readShape: boolean = true,
): Float64Array {
  if (readShape) body.read(second, shape);
  writeAttitude(state[3]!, state[4]!, state[5]!, state[6]!, turn, 0);
  const s0: number = shape[0]!;
  const s1: number = shape[1]!;
  const s2: number = shape[2]!;
  const s3: number = shape[3]!;
  const s4: number = shape[4]!;
  const s5: number = shape[5]!;
  const x: number = turn[0]! * s0 + turn[1]! * s1 + turn[2]! * s2;
  const y: number = turn[3]! * s0 + turn[4]! * s1 + turn[5]! * s2;
  const z: number = turn[6]! * s0 + turn[7]! * s1 + turn[8]! * s2;
  const dx: number = turn[0]! * s3 + turn[1]! * s4 + turn[2]! * s5;
  const dy: number = turn[3]! * s3 + turn[4]! * s4 + turn[5]! * s5;
  const dz: number = turn[6]! * s3 + turn[7]! * s4 + turn[8]! * s5;
  const a: number = state[10]!;
  const b: number = state[11]!;
  const c: number = state[12]!;
  out.set(state);
  out[0] = out[0]! - side * x;
  out[1] = out[1]! - side * y;
  out[2] = out[2]! - side * z;
  out[7] = out[7]! - side * (dx + b * z - c * y);
  out[8] = out[8]! - side * (dy + c * x - a * z);
  out[9] = out[9]! - side * (dz + a * y - b * x);
  return out;
}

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
  return writeRootInto(
    body,
    second,
    state,
    side,
    new Float64Array(15),
    new Float64Array(9),
    new Float64Array(STATE),
    true,
  );
}

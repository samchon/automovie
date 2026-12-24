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
  const [[x, y, z], [dx, dy, dz]]: readonly number[][] = [0, 3].map((at) =>
    [0, 1, 2].map(
      (row) => turn[3 * row] * shape[at] + turn[3 * row + 1] * shape[at + 1] + turn[3 * row + 2] * shape[at + 2],
    ),
  );
  const [a, b, c]: [number, number, number] = [state[10], state[11], state[12]];
  const out: Float64Array = new Float64Array(STATE);
  out.set(state);
  for (const [axis, value] of [x, y, z].entries()) out[axis] -= side * value;
  for (
    const [axis, value] of
    [dx + b * z - c * y, dy + c * x - a * z, dz + a * y - b * x].entries()
  )
    out[7 +
    axis] -=
    side * value;
  return out;
}

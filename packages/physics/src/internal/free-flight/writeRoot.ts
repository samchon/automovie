import type { IFlightBody } from "./IFlightBody";
import { STATE } from "./STATE";
import { writeRootInto } from "./writeRootInto";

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

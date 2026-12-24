import { STATE } from "../free-flight/STATE";
import type { ILooseRigid } from "./ILooseRigid";
import { MOMENTA } from "./MOMENTA";
import { readMomentum } from "./readMomentum";

/** Read what {@link MOMENTA} names of all rigid bodies from their states. */
export function readMomenta(
  rigids: readonly ILooseRigid[],
  states: Float64Array,
  second: number,
): Float64Array {
  const out: Float64Array = new Float64Array(MOMENTA * rigids.length);
  for (const [number, rigid] of rigids.entries()) {
    rigid.watch?.(states);
    out.set(
      readMomentum(rigid, states.subarray(STATE * number, STATE * (number + 1)), second).values,
      MOMENTA * number,
    );
  }
  return out;
}

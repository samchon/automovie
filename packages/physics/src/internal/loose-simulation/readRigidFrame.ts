import { STATE } from "../free-flight/STATE";
import { writeRoot } from "../free-flight/writeRoot";
import { FRAME } from "../influence/FRAME";
import { writeRootFrame } from "../influence/writeRootFrame";
import type { ILooseRigid } from "./ILooseRigid";

/**
 * Read the frame of the link of a rigid body, in motion.
 *
 * @param states Thirteen numbers for each rigid body, about its centre of mass.
 * @param number Number of the rigid body.
 */
export function readRigidFrame(rigids: readonly ILooseRigid[], states: Float64Array, number: number, second: number): Float64Array {
  const out: Float64Array = new Float64Array(FRAME);
  writeRootFrame(writeRoot(rigids[number].shape, second, states.subarray(STATE * number, STATE * (number + 1)), 1), out, 0);
  return out;
}

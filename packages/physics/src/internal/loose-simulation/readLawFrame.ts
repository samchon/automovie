import type { ILooseCase } from "./ILooseCase";
import type { ILooseLaw } from "./ILooseLaw";
import { readEnd } from "./readEnd";

/** No points tell the frame of a law. */
const NONE: Float64Array = new Float64Array(0);

/**
 * Read the frame in which a field or a fluid on loose parts is stated, in motion.
 *
 * @param states Thirteen numbers for each rigid body.
 */
export function readLawFrame(
  one: Pick<ILooseCase, "movers" | "rigids" | "shifts" | "report" | "distance">,
  { frame }: Pick<ILooseLaw, "frame">,
  states: Float64Array,
  second: number,
): Float64Array {
  return readEnd(one, frame, NONE, states, second).frame!;
}

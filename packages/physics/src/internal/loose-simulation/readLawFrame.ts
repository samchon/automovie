import type { ILooseLaw } from "./ILooseLaw";
import type { ILooseReader } from "./ILooseReader";
import { readEnd } from "./readEnd";

/**
 * Read the frame in which a field or a fluid on loose parts is stated, in motion.
 *
 * @param states Thirteen numbers for each rigid body.
 */
export function readLawFrame(
  one: ILooseReader,
  { frame }: Pick<ILooseLaw, "frame">,
  places: Float64Array,
  states: Float64Array,
  second: number,
): Float64Array {
  return readEnd(one, frame, places, states, second).frame!;
}

import { shiftSurfaceLevel } from "../influence/shiftSurfaceLevel";
import type { ILooseLaw } from "./ILooseLaw";
import type { ILooseReader } from "./ILooseReader";
import { readEnd } from "./readEnd";

const LEVEL_VALUE: Float64Array = new Float64Array(1);
const LEVEL_RATE: Float64Array = new Float64Array(1);

/**
 * Read the frame in which a field or a fluid on loose parts is stated, in motion.
 *
 * @param states Thirteen numbers for each rigid body.
 * @param side Whether what leads counts as it was before a jump at the second or as it goes on.
 */
export function readLawFrame(
  one: ILooseReader,
  { frame, law }: Pick<ILooseLaw, "frame"> & { readonly law?: ILooseLaw["law"] },
  places: Float64Array,
  states: Float64Array,
  second: number,
  side: "left" | "right" = "right",
): Float64Array {
  const base: Float64Array = readEnd(one, frame, places, states, second, side).frame!;
  if (law?.type !== "fluid" || !law.level) return base;
  const shifted: Float64Array = base.slice();
  shiftSurfaceLevel(law.level, second, shifted, LEVEL_VALUE, LEVEL_RATE, side);
  return shifted;
}

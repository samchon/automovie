import { FRAME } from "../influence/FRAME";
import { carryFrame } from "../influence/carryFrame";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseEnd } from "./ILooseEnd";
import type { ILooseRigid } from "./ILooseRigid";
import { readMover } from "./readMover";
import { readRigidFrame } from "./readRigidFrame";

/**
 * Read a frame on something that leads or on a rigid body, in motion.
 *
 * @param states Thirteen numbers for each rigid body.
 * @param side Whether something that leads counts as it was before a jump at the second or as it goes on.
 */
export function readSeat(
  one: Pick<ILooseCase, "movers" | "shifts"> & { readonly rigids: readonly Pick<ILooseRigid, "shape">[] },
  { mover, rigid, shift, own }: Pick<ILooseEnd, "mover" | "rigid" | "shift" | "own">,
  states: Float64Array,
  second: number,
  side: "left" | "right" = "right",
): Float64Array {
  if (rigid < 0) return readMover(one.movers[mover], own, second, side);
  const frame: Float64Array = new Float64Array(FRAME);
  carryFrame(
    readRigidFrame(one, states, rigid, second, shift, side),
    0,
    own!,
    0,
    frame,
    0,
  );
  return frame;
}

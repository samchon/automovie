import { FRAME } from "../influence/FRAME";
import { carryFrame } from "../influence/carryFrame";
import type { IJointReading } from "./IJointReading";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseJoint } from "./ILooseJoint";
import { readJoint } from "./readJoint";
import { readMover } from "./readMover";
import { readRigidFrame } from "./readRigidFrame";

/**
 * Read a loose joint between its two sides as they stand.
 *
 * @param states Thirteen numbers for each rigid body.
 * @param turns Coordinates of all joints from which those of this one go on.
 * @param side Whose rates count when the carrier is led and jumps at this second.
 * @param led The frame of a led carrier at this second and side, for a caller that has it already.
 * @returns The frame of the joint in the world, the frame of the link that it moves, and its
 *   coordinates.
 */
export function readHinge(
  one: Pick<ILooseCase, "rigids" | "movers" | "shifts">,
  joint: ILooseJoint,
  states: Float64Array,
  turns: Float64Array,
  second: number,
  side: "left" | "right",
  led?: Float64Array | null,
): { readonly base: Float64Array; readonly link: Float64Array; readonly reading: IJointReading } {
  const { child, parent, mover, shift, frame, first, freedoms } = joint;
  const carrier: Float64Array = parent < 0
    ? (led ?? readMover(one.movers[mover], null, second, side))
    : readRigidFrame(one, states, parent, second, shift, side);
  const base: Float64Array = new Float64Array(FRAME);
  carryFrame(carrier, 0, frame, 0, base, 0);
  const link: Float64Array = readRigidFrame(
    one,
    states,
    child,
    second,
    -1,
    side,
  );
  return {
    base,
    link,
    reading: readJoint(joint, base, link, [
      ...turns.subarray(first, first + freedoms.length),
    ]),
  };
}

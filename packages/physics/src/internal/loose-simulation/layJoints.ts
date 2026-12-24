import { STATE } from "../free-flight/STATE";
import { writeRoot } from "../free-flight/writeRoot";
import { FRAME } from "../influence/FRAME";
import { carryFrame } from "../influence/carryFrame";
import type { ILooseCase } from "./ILooseCase";
import { readFrameTurn } from "./readFrameTurn";
import { readMover } from "./readMover";
import { readPoseFrame } from "./readPoseFrame";
import { readRigidFrame } from "./readRigidFrame";

/**
 * Lay the links behind loose joints at values of their coordinates, at rest.
 *
 * @param turns Radians and metres of all coordinates.
 * @param states Thirteen numbers for each rigid body. Those of bodies behind no joint stand
 *   in it, the others are written.
 */
export function layJoints(
  one: ILooseCase,
  turns: Float64Array,
  states: Float64Array,
  second: number,
): void {
  const { joints, rigids, movers } = one;
  for (
    const { child, parent, mover, shift, frame, motion, first, freedoms } of
    joints
  ) {
    const carrier: Float64Array = parent < 0
      ? readMover(movers[mover], null, second, "right")
      : readRigidFrame(one, states, parent, second, shift);
    const [base, link]: readonly Float64Array[] = [
      new Float64Array(FRAME),
      new Float64Array(FRAME),
    ];
    carryFrame(carrier, 0, frame, 0, base, 0);
    carryFrame(
      base,
      0,
      readPoseFrame(motion, [...turns.subarray(first, first + freedoms.length)]),
      0,
      link,
      0,
    );
    const root: Float64Array = new Float64Array(STATE);
    root.set(link.subarray(0, 3), 0);
    root.set(readFrameTurn(link), 3);
    const state: Float64Array = writeRoot(
      rigids[child].shape,
      second,
      root,
      -1,
    );
    state.fill(0, 7);
    states.set(state, STATE * child);
  }
}

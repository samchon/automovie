import { FRAME } from "../influence/FRAME";
import { carryFrame } from "../influence/carryFrame";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseEnd } from "./ILooseEnd";
import { readMover } from "./readMover";
import { readRigidFrame } from "./readRigidFrame";

/**
 * Read where one end of a hold is at a second, and its frame when it has one.
 *
 * @param states Thirteen numbers for each rigid body.
 */
export function readEnd(
  one: Pick<ILooseCase, "movers" | "rigids" | "shifts">,
  { points, weights, mover, rigid, shift, own }: ILooseEnd,
  places: Float64Array,
  states: Float64Array,
  second: number,
): { readonly place: readonly [number, number, number]; readonly frame: Float64Array | null } {
  if (mover >= 0) {
    const frame: Float64Array = readMover(one.movers[mover], own, second, "right");
    return { place: [frame[0], frame[1], frame[2]], frame };
  }
  if (rigid >= 0) {
    const frame: Float64Array = new Float64Array(FRAME);
    carryFrame(readRigidFrame(one, states, rigid, second, shift), 0, own!, 0, frame, 0);
    return { place: [frame[0], frame[1], frame[2]], frame };
  }
  const place: [number, number, number] = [0, 0, 0];
  for (const [k, point] of points.entries())
    for (let axis: number = 0; axis < 3; ++axis) place[axis] += weights[k] * places[3 * point + axis];
  return { place, frame: null };
}

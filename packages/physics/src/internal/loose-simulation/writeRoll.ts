import { turnInto } from "../influence/turnInto";
import { turnVector } from "../influence/turnVector";
import type { ILooseGrip } from "./ILooseGrip";
import type { ILooseHit } from "./ILooseHit";
import type { ILooseMeet } from "./ILooseMeet";
import type { ILooseRoll } from "./ILooseRoll";
import type { ILooseSpot } from "./ILooseSpot";
import type { ILooseSystem } from "./ILooseSystem";
import { addMoment } from "./addMoment";
import { multiplyTurns } from "./multiplyTurns";
import { pushSpring } from "./pushSpring";
import { readFrameTurn } from "./readFrameTurn";
import { readTurn } from "./readTurn";

/**
 * Write what holds back a body that rolls on another one.
 *
 * The force that bears it lies ahead of the touch by a length that the materials tell. That is a
 * moment of this length times the push, against the rolling. Below it the body stands, held by a
 * spring for its turn as friction holds it for its way. A turn about the normal is no rolling.
 *
 * @param hits What both push at the present places.
 * @param grips How both sides move, the second one with a negative share.
 * @param frames The link of each solid at the begin and at the end of the step.
 * @param give Radians for each newton metre of the spring.
 * @param old What both kept of the step before.
 * @returns `null` when nothing presses.
 * @reference Project Chrono b9c74569c8de (BSD-3-Clause),
 *   src/chrono/solver/ChConstraintRollingNormal.cpp: a moment across the normal of at most a
 *   length times the normal force. There the push is projected with it. Here the push stands;
 *   https://github.com/projectchrono/chrono
 * @reference Ai, Chen, Rotter and Ooi, Assessment of rolling
 *   resistance models in discrete element simulations, Powder Technology 206, 2011, type C: the
 *   spring that slips, which lets a body stand on a slope.
 */
export function writeRoll(
  system: ILooseSystem,
  meet: ILooseMeet,
  hits: readonly ILooseHit[],
  grips: readonly ILooseGrip[],
  frames: readonly (readonly [Float64Array, Float64Array])[],
  give: number,
  old: ILooseSpot | undefined,
): ILooseRoll | null {
  const { a, b, rule: { rolling } } = meet;
  let push: number = 0;
  const [normal, place]: [number[], number[]] = [[0, 0, 0], [0, 0, 0]];
  for (const { force, normal: own, place: at } of hits) {
    const press: number = -(force[0] * own[0] + force[1] * own[1] + force[2] * own[2]);
    push += press;
    for (let axis: number = 0; axis < 3; ++axis) {
      normal[axis] += press * own[axis];
      place[axis] += press * at[axis];
    }
  }
  const size: number = Math.sqrt(normal[0] ** 2 + normal[1] ** 2 + normal[2] ** 2);
  if (!(push > 0) || !(size > 0)) return null;
  const n: readonly number[] = normal.map((value) => value / size);
  const [first, second]: readonly (readonly [number, number, number])[] = [a, b].map((solid) => {
    const [x, y, z, w] = readFrameTurn(frames[solid][0]);
    return readTurn(multiplyTurns(readFrameTurn(frames[solid][1]), [-x, -y, -z, w]));
  });
  const after: Float64Array = frames[b][1];
  const kept: readonly number[] = old ? turnVector(after, { x: old.slip[0], y: old.slip[1], z: old.slip[2] }, 1) : [0, 0, 0];
  const turned: readonly number[] = kept.map((value, axis) => value + first[axis] - second[axis]);
  const spin: number = turned[0] * n[0] + turned[1] * n[1] + turned[2] * n[2];
  const spring = pushSpring([turned[0] - spin * n[0], turned[1] - spin * n[1], turned[2] - spin * n[2]], give, rolling * push);
  // Without the part about the normal, which nothing holds here.
  addMoment(system, grips, spring.force, spring.stiffness.map((value, k) => {
    const row: number = Math.floor(k / 3);
    return value - n[k % 3] * (spring.stiffness[3 * row] * n[0] + spring.stiffness[3 * row + 1] * n[1] + spring.stiffness[3 * row + 2] * n[2]);
  }));
  const [x, y, z]: readonly number[] = spring.force.map((value) => -give * value);
  return {
    meet, moment: spring.force, place: [place[0] / push, place[1] / push, place[2] / push],
    spot: { a, b, id: 0, kind: "rolls", slip: turnInto(after, 0, x, y, z), foot: [0, 0, 0], sunk: 0 },
  };
}

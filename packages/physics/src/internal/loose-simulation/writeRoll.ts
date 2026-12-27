import { turnInto } from "../influence/turnInto";
import { turnVector } from "../influence/turnVector";
import type { ILooseGrip } from "./ILooseGrip";
import type { ILooseHit } from "./ILooseHit";
import type { ILooseMeet } from "./ILooseMeet";
import type { ILooseRoll } from "./ILooseRoll";
import type { ILooseSpot } from "./ILooseSpot";
import type { ILooseSystem } from "./ILooseSystem";
import { addMoment } from "./addMoment";
import { listAnswering } from "./listAnswering";
import { multiplyTurns } from "./multiplyTurns";
import { pushSpring } from "./pushSpring";
import { readFrameTurn } from "./readFrameTurn";
import { readTurn } from "./readTurn";

/** Lever of the friction in an even round patch, as a share of its radius: the mean distance from the middle. */
const PATCH: number = 2 / 3;

/**
 * Write what holds back a body that rolls or spins on another one.
 *
 * The force that bears it lies ahead of the touch by a length that the materials tell. That is a
 * moment of this length times the push, against the rolling. Below it the body stands, held by a
 * spring for its turn as friction holds it for its way.
 *
 * A turn about the normal is no rolling. There the friction over the patch on which a round body
 * lies holds it back, by at most the push times the friction times two thirds of the radius of
 * that patch. Several points beside each other hold it by their levers, which is no part of this.
 * Once it spins, the friction of a touch in motion counts until the spin stands still.
 *
 * @param hits What both push at the present places.
 * @param wides Radius of the patch at each of them, metres, 0 for none.
 * @param grips How both sides move, the second one with a negative share.
 * @param frames The link of each solid at the begin and at the end of the step.
 * @param give Radians for each newton metre of the spring.
 * @param old What both kept of the step before.
 * @returns `null` when nothing presses.
 * @reference [Project Chrono](https://github.com/projectchrono/chrono): rolling
 *   resistance moment bounded by a length times the normal force
 * @reference Ai, Chen, Rotter and Ooi, Assessment of rolling resistance models in
 *   discrete element simulations, Powder Technology 206, 2011, type C: the spring that
 *   slips, which lets a body stand on a slope.
 */
export function writeRoll(
  system: ILooseSystem,
  meet: ILooseMeet,
  hits: readonly ILooseHit[],
  wides: readonly number[],
  grips: readonly ILooseGrip[],
  frames: readonly (readonly [Float64Array, Float64Array])[],
  give: number,
  old: ILooseSpot | undefined,
  reach: number = 0,
): ILooseRoll | null {
  const { a, b, rule: { rolling, friction, sliding, still } } = meet;
  const slides: boolean = sliding < friction && (old?.slides ?? false);
  let [push, drill]: [number, number] = [0, 0];
  const [normal, place]: [number[], number[]] = [
    [0, 0, 0],
    [0, 0, 0],
  ];
  for (const [hit, { force, normal: own, place: at }] of hits.entries()) {
    const press: number = -(force[0] * own[0] +
      force[1] * own[1] +
      force[2] * own[2]);
    push += press;
    drill += PATCH * (slides ? sliding : friction) * press * wides[hit];
    for (let axis: number = 0; axis < 3; ++axis) {
      normal[axis] += press * own[axis];
      place[axis] += press * at[axis];
    }
  }
  const size: number = Math.sqrt(
    normal[0] * normal[0] + normal[1] * normal[1] + normal[2] * normal[2],
  );
  if (!(push > 0) || !(size > 0)) return null;
  const n: readonly number[] = normal.map((value) => value / size);
  const [first, second]: readonly (readonly [number, number, number])[] = [a, b].map(
    (solid) => {
      const [x, y, z, w] = readFrameTurn(frames[solid][0]);
      return readTurn(
        multiplyTurns(readFrameTurn(frames[solid][1]), [-x, -y, -z, w]),
      );
    },
  );
  const after: Float64Array = frames[b][1];
  const kept: readonly number[] = old
    ? turnVector(after, { x: old.slip[0], y: old.slip[1], z: old.slip[2] }, 1)
    : [0, 0, 0];
  const turned: readonly number[] = kept.map(
    (value, axis) => value + first[axis] - second[axis],
  );
  const spin: number = turned[0] * n[0] + turned[1] * n[1] + turned[2] * n[2];
  // What nothing holds has no spring, also where it has not turned yet.
  const spring = rolling > 0
    ? pushSpring(
        [
          turned[0] - spin * n[0],
          turned[1] - spin * n[1],
          turned[2] - spin * n[2],
        ],
        give,
        rolling * push,
      )
    : null;
  const [begun, ended]: readonly number[] = [0, 1].map((side) =>
    [0, 1, 2].reduce(
      (sum, axis) => sum + (frames[a][side][15 + axis] - frames[b][side][15 + axis]) * n[axis],
      0,
    ),
  );
  // Damp the stick-phase torsional penalty spring (Ai et al. 2011 type C) so arresting a spin settles without ringing.
  const dampFactor: number = reach > 0 ? 4 : 0;
  const rawTwist: number = drill > 0
    ? -(spin + dampFactor * reach * ended) / give
    : 0;
  const holds: boolean = drill > 0 && Math.abs(rawTwist) <= drill;
  const twist: number = holds
    ? rawTwist
    : -Math.sign(spin + dampFactor * reach * ended) * drill;
  const stays: boolean = sliding < friction &&
    wides.some((wide) => wide > 0) &&
    !holds &&
    spin !== 0 &&
    (!slides ||
    begun * ended >= 0);
  const moment: [number, number, number] = [0, 0, 0];
  const stiffness: number[] = Array.from({ length: 9 }, () => 0);
  const twistStiff: number = holds ? (1 + dampFactor) / give : 0;
  for (let row: number = 0; row < 3; ++row) {
    moment[row] = (spring?.force[row] ?? 0) + twist * n[row];
    const rise: readonly number[] = spring
      ? spring.stiffness.slice(3 * row, 3 * row + 3)
      : [0, 0, 0];
    const own: number = rise[0] * n[0] + rise[1] * n[1] + rise[2] * n[2];
    // Each of both springs answers to its own part of the turn alone.
    for (let column: number = 0; column < 3; ++column)
      stiffness[3 * row +
      column] = rise[column] - own * n[column] + n[row] * n[column] * twistStiff;
  }
  addMoment(system, grips, moment, stiffness, listAnswering(grips, still));
  // Store only the elastic spring part of the torsional angle (clamped to Coulomb limit), not the viscous rate term.
  const elasticTwist: number = holds
    ? Math.max(-drill, Math.min(drill, -spin / give))
    : twist;
  const stored: readonly number[] = [0, 1, 2].map(
    (row) => (spring?.force[row] ?? 0) + elasticTwist * n[row],
  );
  const [x, y, z]: readonly number[] = stored.map((value) => -give * value);
  return {
    meet,
    moment,
    turns: stays !== slides,
    place: [place[0] / push, place[1] / push, place[2] / push],
    spot: {
      a,
      b,
      id: 0,
      kind: "rolls",
      slip: turnInto(after, 0, x, y, z),
      foot: [0, 0, 0],
      sunk: 0,
      slides: stays,
    },
  };
}

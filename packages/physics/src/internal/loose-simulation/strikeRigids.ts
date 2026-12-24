import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";
import type { IAutoMovieStagingResult, IAutoMovieVector3 } from "@automovie/interface";

import { AutoMoviePhysicsImpact } from "../../services/AutoMoviePhysicsImpact";
import { STATE } from "../free-flight/STATE";
import { refuseInfluence } from "../influence/refuseInfluence";
import { turnVector } from "../influence/turnVector";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseEnd } from "./ILooseEnd";
import type { ILooseHit } from "./ILooseHit";
import type { ILooseLoad } from "./ILooseLoad";
import type { ILooseState } from "./ILooseState";
import type { ILooseStrike } from "./ILooseStrike";
import type { ILooseSystem } from "./ILooseSystem";
import { LOOSE } from "./LOOSE";
import { namePart } from "./namePart";
import { readEnd } from "./readEnd";
import { readHinge } from "./readHinge";
import { readMomenta } from "./readMomenta";
import { readMomentum } from "./readMomentum";
import { readMover } from "./readMover";
import { readSpeed } from "./readSpeed";

/** Share of the tolerance that a rebound has to rise so that it is one. */
const RISES: number = 1 / 10;

/** Three directions of the world. */
const AXES: readonly (readonly [number, number, number])[] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];

/**
 * Give all rigid bodies the speeds that they have after the impacts of one second.
 *
 * Everything that touches, every joint and every hold between bodies is resolved together.
 * A cord is no part of it. It has no mass at one point that could stop a body at once, and
 * takes the new speed in the next step.
 *
 * @param state The state in which they meet.
 * @param hits What touches then.
 * @returns The state afterwards, what led things received, and the impacts.
 */
export function strikeRigids(
  one: ILooseCase,
  system: ILooseSystem,
  state: ILooseState,
  hits: readonly ILooseHit[],
  second: number,
): IAutoMovieStagingResult<{ readonly state: ILooseState; readonly pushes: readonly ILooseLoad[]; readonly strikes: readonly ILooseStrike[] }> {
  const { rigids, movers, solids, carriers, joints, holds, distance, props: { gravity } } = one;
  const degrees: number = Math3.degrees(1);
  const weight: number = Math.sqrt(gravity.x ** 2 + gravity.y ** 2 + gravity.z ** 2);
  function vector(from: ArrayLike<number>, at: number, share: number = 1): IAutoMovieVector3 {
    return { x: share * from[at], y: share * from[at + 1], z: share * from[at + 2] };
  }
  const frames: readonly Float64Array[] = movers.map((mover) => readMover(mover, null, second, "left"));
  /** The side of a rigid body, or that of a mover. What leads goes on as it was. */
  function sideOf(rigid: number, mover: number): AutoMoviePhysicsImpact.ISide {
    return { body: rigid >= 0 ? rigid : rigids.length + mover, link: 0, answers: rigid >= 0 };
  }

  const met: readonly ILooseHit[] = hits.filter(({ meet: { rule } }) => rule.kind === "meets");
  const touches: AutoMoviePhysicsImpact.ITouch[] = [];
  for (const { meet: { a, b, rule }, place, normal } of met) {
    const { friction, restitution, stated, statement } = rule;
    if (friction === null || restitution === null) {
      const what: string = friction === null ? "friction" : "restitution";
      return refuseInfluence(LOOSE, "missing", [second, solids[a].part.body, solids[b].part.body], `the ${what} of both materials, or a stated one`, `${namePart(solids[a].part)} of "${solids[a].solid.material}" strikes ${namePart(solids[b].part)} of "${solids[b].solid.material}" at second ${second}, and their ${what} is not known.`, "State it for both materials, or what the pair does.");
    }
    const [u, v]: readonly (readonly number[])[] = [a, b].map((solid) => (solids[solid].rigid >= 0
      ? speedOf(state.rigids.subarray(STATE * solids[solid].rigid, STATE * (solids[solid].rigid + 1)), place) : readSpeed(frames[carriers[solid]], place)));
    const closes: number = normal.reduce((sum, value, axis) => sum + value * (u[axis] - v[axis]), 0);
    const rises: boolean = (restitution * closes) ** 2 > 2 * weight * RISES * distance;
    touches.push({
      statement, a: sideOf(solids[a].rigid, carriers[a]), b: sideOf(solids[b].rigid, carriers[b]), point: vector(place, 0), normal: vector(normal, 0),
      response: { friction, restitution: rises ? restitution : 0, stated: rises && stated, compliance: null },
    });
  }

  /** Conditions between a carrier and what it holds, with their rows as a turn and a way. */
  const joins: { readonly join: AutoMoviePhysicsImpact.IJoin; readonly carrier: readonly [rigid: number, mover: number] }[] = [];
  function tie(statement: number, [rigid, mover]: readonly [number, number], child: AutoMoviePhysicsImpact.ISide, place: ArrayLike<number>, rows: readonly (readonly number[])[]): void {
    joins.push({
      carrier: [rigid, mover],
      join: { statement, a: sideOf(rigid, mover), b: child, point: vector(place, 0), rows: Float64Array.from(rows.flat()), speeds: new Float64Array(rows.length) },
    });
  }
  for (const joint of joints) {
    const { base, link, reading: { closed } } = readHinge(one, joint, state.rigids, state.turns, second, "left");
    tie(-1, [joint.parent, joint.mover], sideOf(joint.child, -1), link, closed.map((row) =>
      [...turnVector(base, { x: row[3], y: row[4], z: row[5] }, 1), ...turnVector(base, { x: row[0], y: row[1], z: row[2] }, 1)]));
  }
  for (const [hold, { statement, a, b, directions, turns }] of holds.entries()) {
    if (system.holds[hold] < 0 || a.points.length > 0 || b.points.length > 0) continue;
    const [first, firm]: readonly ILooseEnd[] = a.rigid >= 0 ? [a, b] : [b, a];
    const { frame } = readEnd(one, b, state.places, state.rigids, second);
    const ways: readonly (readonly number[])[] = Array.from({ length: directions.length / 3 }, (_, row) =>
      [0, 0, 0, ...turnVector(frame!, { x: directions[3 * row], y: directions[3 * row + 1], z: directions[3 * row + 2] }, 1)]);
    tie(statement, [firm.rigid, firm.mover], sideOf(first.rigid, -1), readEnd(one, first, state.places, state.rigids, second).place,
      turns ? [...ways, ...AXES.map((axis) => [...axis, 0, 0, 0])] : ways);
  }
  for (const { meet: { a, b, rule }, place } of hits)
    if (rule.kind === "sticks") tie(rule.statement, [solids[b].rigid, carriers[b]], sideOf(solids[a].rigid, -1), place, AXES.map((axis) => [0, 0, 0, ...axis]));

  const resolved = AutoMoviePhysicsImpact.resolve({
    bodies: [
      ...rigids.map(({ mass }, number): AutoMoviePhysicsImpact.IBody => {
        const own: Float64Array = state.rigids.subarray(STATE * number, STATE * (number + 1));
        return {
          body: number, root: "answers", freedoms: [],
          links: [{ origin: vector(own, 0), centre: vector(own, 0), mass, inertia: readMomentum(rigids[number], own, second).inertia, linear: vector(own, 7), angular: vector(own, 10, degrees) }],
        };
      }),
      ...frames.map((frame, mover): AutoMoviePhysicsImpact.IBody => ({
        body: rigids.length + mover, root: "keeps", freedoms: [],
        links: [{ origin: vector(frame, 0), centre: vector(frame, 0), mass: null, inertia: new Float64Array(6), linear: vector(frame, 12), angular: vector(frame, 15, degrees) }],
      })),
    ],
    touches, joins: joins.map(({ join }) => join), pushes: [], wanted: null,
  });
  if (!resolved.success) return resolved;

  const after: Float64Array = state.rigids.slice();
  for (const number of rigids.keys()) {
    const { linear, angular } = resolved.value.bodies[number];
    after.set([linear.x, linear.y, linear.z, angular.x / degrees, angular.y / degrees, angular.z / degrees], STATE * number + 7);
  }
  const impulses: readonly (readonly [number, number, number])[] = resolved.value.touches.map(({ impulse: { x, y, z } }) => [x, y, z]);
  const pushes: readonly ILooseLoad[] = [
    ...met.flatMap(({ meet: { b, rule }, place }, index): ILooseLoad[] =>
      (carriers[b] < 0 ? [] : [{ statement: rule.statement, mover: carriers[b], force: impulses[index], point: place }])),
    ...joins.flatMap(({ join: { statement, rows, point }, carrier: [, mover] }, index): ILooseLoad[] => {
      if (mover < 0) return [];
      const push: Float64Array = resolved.value.joins[index];
      const [u, v, w, x, y, z]: readonly number[] = [0, 1, 2, 3, 4, 5].map((k) => push.reduce((sum, value, row) => sum - value * rows[6 * row + k], 0));
      return [{ statement, mover, force: [x, y, z], moment: [u, v, w], point: [point.x, point.y, point.z] }];
    }),
  ];
  const momenta: Float64Array = readMomenta(rigids, after, second);
  return {
    success: true,
    value: {
      pushes,
      strikes: met.flatMap(({ meet, place, strikes }, index) => (strikes ? [{ meet, place, impulse: impulses[index] }] : [])),
      state: { ...state, rigids: after, rigidsBefore: after, momenta, momentaBefore: momenta, turnsBefore: state.turns, step: 0, calm: 0 },
    },
  };
}

/** Speed of a place that a rigid body carries, from its state about its centre of mass. */
function speedOf(state: Float64Array, place: readonly number[]): readonly [number, number, number] {
  const [x, y, z]: readonly number[] = place.map((one, axis) => one - state[axis]);
  return [state[7] + state[11] * z - state[12] * y, state[8] + state[12] * x - state[10] * z, state[9] + state[10] * y - state[11] * x];
}

import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMoviePhysicsImpact } from "../../services/AutoMoviePhysicsImpact";
import type { IFindingReport } from "../findings/IFindingReport";
import { STATE } from "../free-flight/STATE";
import { turnVector } from "../influence/turnVector";
import type { ILooseBreaks } from "./ILooseBreaks";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseEnd } from "./ILooseEnd";
import type { ILooseHit } from "./ILooseHit";
import type { ILooseLoad } from "./ILooseLoad";
import type { ILooseState } from "./ILooseState";
import type { ILooseStrike } from "./ILooseStrike";
import type { ILooseSystem } from "./ILooseSystem";
import { RISES } from "./RISES";
import { isBorne } from "./isBorne";
import { readEnd } from "./readEnd";
import { readHinge } from "./readHinge";
import { readMomenta } from "./readMomenta";
import { readMomentum } from "./readMomentum";
import { readMover } from "./readMover";
import { readRigidFrame } from "./readRigidFrame";
import { readRows } from "./readRows";
import { readSpeed } from "./readSpeed";
import { shareLoad } from "./shareLoad";
import { squared } from "./squared";

/** What carries something: a rigid body, or a mover, and what moves inside the body. */
type ICarrier = readonly [rigid: number, mover: number, shift: number];

/** Three directions of the world. */
const AXES: readonly (readonly [number, number, number])[] = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];

/**
 * Give all rigid bodies the speeds that they have after the impacts of one second.
 *
 * Everything that touches, every joint and every hold between bodies is resolved together.
 * A cord is no part of it. It has no mass at one point that could stop a body at once, and
 * takes the new speed in the next step.
 *
 * A link that moves inside a rigid body goes on moving there as it did. In the impact it is a link of
 * that body without a mass, whose speed is its own, because the mass of the body counts as a whole.
 *
 * An impact is over within the time that counts as nothing. So what it hands through a joint or a hold is at least
 * that push over this time, and one that does not bear it parts behind the impact.
 *
 * @param state The state in which they meet.
 * @param hits What touches then.
 * @returns The state afterwards, what led things and rigid bodies received by anything but a joint, the impacts, and
 *   the numbers of the holds and joints that part.
 */
export function strikeRigids(
  one: ILooseCase,
  system: ILooseSystem,
  state: ILooseState,
  hits: readonly ILooseHit[],
  second: number,
): { readonly state: ILooseState; readonly pushes: readonly ILooseLoad[]; readonly strikes: readonly ILooseStrike[]; readonly parted: readonly number[]; readonly dropped: readonly number[] } {
  const { report, rigids, shifts, movers, solids, carriers, joints, holds, distance, time, props: { gravity } } = one;
  const degrees: number = Math3.degrees(1);
  const weight: number = Math.sqrt(
    gravity.x * gravity.x + gravity.y * gravity.y + gravity.z * gravity.z,
  );
  function vector(
    from: ArrayLike<number>,
    at: number,
    share: number = 1,
  ): IAutoMovieVector3 {
    return {
      x: share * from[at],
      y: share * from[at + 1],
      z: share * from[at + 2],
    };
  }
  const frames: readonly Float64Array[] = movers.map((mover) =>
    readMover(mover, null, second, "left"),
  );
  /** What moves inside each rigid body. */
  const inner: readonly (readonly number[])[] = rigids.map((_, number) =>
    [...shifts.keys()].filter((shift) => shifts[shift].rigid === number),
  );
  /** The side of a rigid body, or that of a mover. What leads goes on as it was. */
  function sideOf(
    rigid: number,
    mover: number,
    shift: number,
  ): AutoMoviePhysicsImpact.ISide {
    if (rigid < 0)
      return { body: rigids.length + mover, link: 0, answers: false };
    return {
      body: rigid,
      link: rigids[rigid].shape.firm
        ? 0
        : shift < 0
          ? 1
          : 2 + inner[rigid].indexOf(shift),
      answers: true,
    };
  }
  /** Speed at a place of the solid that touches there. */
  function speedAt(solid: number, place: readonly number[]): readonly number[] {
    const { rigid, shift } = solids[solid];
    if (rigid < 0) return readSpeed(frames[carriers[solid]], place);
    if (!rigids[rigid].shape.firm)
      return readSpeed(readRigidFrame(one, state.rigids, rigid, second, shift, "left"), place);
    return speedOf(
      state.rigids.subarray(STATE * rigid, STATE * (rigid + 1)),
      place,
    );
  }

  const met: readonly ILooseHit[] = hits.filter(
    ({ meet: { rule } }) => rule.kind === "meets",
  );
  const touches: AutoMoviePhysicsImpact.ITouch[] = [];
  function approachAt(
    { a, b }: ILooseHit["meet"],
    place: readonly number[],
  ): readonly [number, number, number] {
    const [u, v]: readonly (readonly number[])[] = [a, b].map((solid) =>
      speedAt(solid, place),
    );
    return [u[0] - v[0], u[1] - v[1], u[2] - v[2]];
  }
  /** A side of a touch. One that the touch does not change goes on as it was, whatever else changes it. */
  function touchedSide(
    { a, b, rule: { still } }: ILooseHit["meet"],
    side: 0 | 1,
  ): AutoMoviePhysicsImpact.ISide {
    const solid: number = side === 0 ? a : b;
    const own: AutoMoviePhysicsImpact.ISide = sideOf(
      solids[solid].rigid,
      carriers[solid],
      solids[solid].shift,
    );
    return still === side ? { ...own, answers: false } : own;
  }
  for (const { meet, place, normal, strikes, spot: { slides } } of met) {
    const { friction, sliding, restitution, stated, statement } = meet.rule;
    const approach: readonly number[] = approachAt(meet, place);
    const closes: number = normal.reduce(
      (sum, value, axis) => sum + value * approach[axis],
      0,
    );
    const rises: boolean = squared(restitution * closes) >
      2 * weight * RISES * distance;
    touches.push({
      statement, a: touchedSide(meet, 0), b: touchedSide(meet, 1), point: vector(place, 0), normal: vector(normal, 0),
      // What held until now has a slip by rounding alone.
      response: { friction, sliding: strikes || slides ? sliding : friction, restitution: rises ? restitution : 0, stated: rises && stated, compliance: null },
    });
  }

  /** Conditions between a carrier and what it holds, with their rows as a turn and a way. */
  const joins: { readonly join: AutoMoviePhysicsImpact.IJoin; readonly carrier: ICarrier; readonly holder: IHolder | null }[] = [];
  function tie(
    statement: number,
    carrier: ICarrier,
    child: AutoMoviePhysicsImpact.ISide,
    place: ArrayLike<number>,
    rows: readonly (readonly number[])[],
    speeds: readonly number[] = [],
    holder: IHolder | null = null,
  ): void {
    joins.push({
      carrier,
      holder,
      join: {
        statement,
        a: sideOf(...carrier),
        b: child,
        point: vector(place, 0),
        rows: Float64Array.from(rows.flat()),
        speeds: Float64Array.from(rows, (_, row) => speeds[row] ?? 0),
      },
    });
  }
  for (const [number, joint] of joints.entries()) {
    if (joint.off) continue;
    const { base, link, reading: { closed } } = readHinge(
      one,
      joint,
      state.rigids,
      state.turns,
      second,
      "left",
    );
    tie(-1, [joint.parent, joint.mover, joint.shift], sideOf(joint.child, -1, -1), link, closed.map((
      row,
    ) =>
      [...turnVector(base, { x: row[3], y: row[4], z: row[5] }, 1), ...turnVector(base, { x: row[0], y: row[1], z: row[2] }, 1)]), [], { type: "joint", number, breaks: joint.breaks });
  }
  /** How many of them are joints. */
  const hinged: number = joins.length;
  for (
    const [hold, { statement, a, b, over, directions, turns, rows, breaks }] of
    holds.entries()
  ) {
    // The length of a way is a bound. An end that is made of others joins more than two bodies, so like an end on
    // points it passes the blow on in the next step.
    if (
      system.holds[hold] < 0 ||
      over ||
      a.made ||
      b.made ||
      a.points.length > 0 ||
      b.points.length > 0
    )
      continue;
    const [first, firm]: readonly ILooseEnd[] = a.rigid >= 0 ? [a, b] : [b, a];
    const [near, far] = [
      readEnd(one, a, state.places, state.rigids, second),
      readEnd(one, b, state.places, state.rigids, second),
    ];
    const { frame } = far;
    const ways: readonly (readonly number[])[] = Array.from({ length: directions.length / 3 }, (
      _,
      row,
    ) =>
      [0, 0, 0, ...turnVector(frame!, { x: directions[3 * row], y: directions[3 * row + 1], z: directions[3 * row + 2] }, 1)]);
    const whole: readonly (readonly number[])[] = turns
      ? [...ways, ...AXES.map((axis) => [...axis, 0, 0, 0])]
      : ways;
    // A bound gives way, so it stops nothing at once.
    const kept = readRows(rows, near, far, second).filter(
      ({ state: acts }) => acts === "held",
    );
    tie(
      statement,
      [firm.rigid, firm.mover, firm.shift],
      sideOf(first.rigid, -1, first.shift),
      near.place,
      [
        ...whole,
        ...kept.map(({ way }) => [...way.slice(3), ...way.slice(0, 3)]),
      ],
      [
        ...whole.map(() => 0),
        ...kept.map(({ rate }) => (first === a ? rate : -rate)),
      ],
      { type: "hold", number: hold, breaks },
    );
  }
  const glued: readonly ILooseHit[] = hits.filter(
    ({ meet: { rule } }) => rule.kind === "sticks",
  );
  /** Number of the condition of the first thing that sticks. */
  const behind: number = joins.length;
  for (const { meet: { a, b, rule }, place } of glued)
    tie(rule.statement, [solids[b].rigid, carriers[b], solids[b].shift], sideOf(solids[a].rigid, -1, solids[a].shift), place, AXES.map((
      axis,
    ) => [0, 0, 0, ...axis]));

  const told: IFindingReport = report.open();
  const resolved: AutoMoviePhysicsImpact.IImpact = told.take(AutoMoviePhysicsImpact.resolve({
    bodies: [
      ...rigids.map(({ mass }, number): AutoMoviePhysicsImpact.IBody => {
        const own: Float64Array = state.rigids.subarray(STATE * number, STATE * (number + 1));
        return {
          body: number, root: "answers", freedoms: [],
          links: [
            { origin: vector(own, 0), centre: vector(own, 0), mass, inertia: readMomentum(rigids[number], own, second).inertia, linear: vector(own, 7), angular: vector(own, 10, degrees) },
            ...(rigids[number].shape.firm ? [] : [-1, ...inner[number]].map((
              shift,
            ) => {
              const frame: Float64Array = readRigidFrame(one, state.rigids, number, second, shift, "left");
              return { origin: vector(frame, 0), centre: vector(frame, 0), mass: 0, inertia: new Float64Array(6), linear: vector(frame, 12), angular: vector(frame, 15, degrees) };
            })),
          ],
        };
      }),
      ...frames.map((frame, mover): AutoMoviePhysicsImpact.IBody => ({
        body: rigids.length + mover, root: "keeps", freedoms: [],
        links: [{ origin: vector(frame, 0), centre: vector(frame, 0), mass: null, inertia: new Float64Array(6), linear: vector(frame, 12), angular: vector(frame, 15, degrees) }],
      })),
    ],
    touches, joins: joins.map(({ join }) => join), pushes: [],
  }));
  // The same is wrong in every impact of the same things, so the first one tells it.
  if (
    told.findings.length > 0 &&
    report.once(`impact/${told.findings.map(({ kind }) => kind).join()}`)
  )
    report.join(told);

  const after: Float64Array = state.rigids.slice();
  for (const number of rigids.keys()) {
    const { linear, angular } = resolved.bodies[number];
    after.set(
      [
        linear.x,
        linear.y,
        linear.z,
        angular.x / degrees,
        angular.y / degrees,
        angular.z / degrees,
      ],
      STATE * number + 7,
    );
  }
  const impulses: readonly (readonly [number, number, number])[] = resolved.touches.map(
    ({ impulse: { x, y, z } }) => [x, y, z],
  );
  /** What a condition does to its carrier: a moment at its place, then a force, newton seconds. */
  function pushOf(index: number): readonly number[] {
    const { rows } = joins[index].join;
    return [0, 1, 2, 3, 4, 5].map((k) =>
      resolved.joins[index].reduce(
        (sum, value, row) => sum - value * rows[6 * row + k],
        0,
      ),
    );
  }
  const pushes: readonly ILooseLoad[] = [
    ...met.flatMap(({ meet, place: point }, index): readonly ILooseLoad[] => {
      const [x, y, z] = impulses[index];
      return shareLoad(one, meet, { force: [-x, -y, -z], point });
    }),
    // Joints come first among them.
    ...joins.slice(hinged).flatMap((
      { join: { statement, b, point }, carrier: [rigid, mover] },
      index,
    ): readonly ILooseLoad[] => {
      const [u, v, w, x, y, z]: readonly number[] = pushOf(hinged + index);
      const place: readonly [number, number, number] = [point.x, point.y, point.z];
      return [
        { statement, mover, rigid, force: [x, y, z], moment: [u, v, w], point: place },
        { statement, mover: -1, rigid: b.body, force: [-x, -y, -z], moment: [-u, -v, -w], point: place },
      ];
    }),
  ];
  const momenta: Float64Array = readMomenta(rigids, after, second);
  const broken: readonly IHolder[] = joins.flatMap(({ holder }, index) => {
    if (!holder || (holder.type === "hold" && state.parted[holder.number] > 0))
      return [];
    const load: readonly number[] = pushOf(index).map((value) => value / time);
    return isBorne(holder.breaks, load.slice(3), load) ? [] : [holder];
  });
  const [dropped, parted]: readonly (readonly number[])[] = (["joint", "hold"] as const).map(
    (type) =>
      broken.filter((one) => one.type === type).map(({ number }) => number),
  );
  const gone: Uint8Array = state.parted.slice();
  for (const hold of parted) gone[hold] = 1;
  return {
    pushes,
    parted,
    dropped,
    strikes: [
      ...met.map((hit, index) => ({ hit, impulse: impulses[index] })),
      // The rows of what sticks are the axes of the world, and its pull acts against them on the carrier.
      ...glued.map((hit, index) => {
        const [x, y, z] = resolved.joins[behind + index];
        return { hit, impulse: [-x, -y, -z] as const };
      }),
    ].flatMap(({ hit: { meet, place, normal, strikes }, impulse }) => (strikes ? [{ meet, place, normal, approach: approachAt(meet, place), impulse }] : [])),
    state: { ...state, parted: gone, rigids: after, rigidsBefore: after, momenta, momentaBefore: momenta, turnsBefore: state.turns, step: 0, jumped: false },
  };
}

/** A joint or a hold that an impact may part. */
interface IHolder {
  readonly type: "joint" | "hold";
  readonly number: number;
  readonly breaks: ILooseBreaks | null;
}

/** Speed of a place that a rigid body carries, from its state about its centre of mass. */
function speedOf(
  state: Float64Array,
  place: readonly number[],
): readonly [number, number, number] {
  const [x, y, z]: readonly number[] = place.map(
    (one, axis) => one - state[axis],
  );
  return [
    state[7] + state[11] * z - state[12] * y,
    state[8] + state[12] * x - state[10] * z,
    state[9] + state[10] * y - state[11] * x,
  ];
}

import { AutoMovieGeometryMath } from "@automovie/geometry";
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
import { MOMENTA } from "./MOMENTA";
import { RISES } from "./RISES";
import { isBorne } from "./isBorne";
import { readEnd } from "./readEnd";
import { readHinge } from "./readHinge";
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
  const degrees: number = AutoMovieGeometryMath.degrees(1);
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
  const met: readonly ILooseHit[] = hits.filter(
    ({ meet: { rule } }) => rule.kind === "meets",
  );
  const glued: readonly ILooseHit[] = hits.filter(
    ({ meet: { rule } }) => rule.kind === "sticks",
  );
  if (met.length === 0 && glued.length === 0) {
    return {
      pushes: [],
      parted: [],
      dropped: [],
      strikes: [],
      state: {
        ...state,
        rigidsBefore: state.rigids,
        momentaBefore: state.momenta,
        turnsBefore: state.turns,
        step: 0,
        jumped: false,
      },
    };
  }

  // Collect only the connected components of rigid bodies reachable from actual striking
  // hits (`strikes === true`) through active joints, active rigid-to-rigid holds, and
  // active rigid-to-rigid contacts, so unrelated non-striking bodies are never dragged
  // into another component's discrete impulse solve.
  const activeRigidsFlag: Uint8Array = new Uint8Array(rigids.length);
  const queue: number[] = [];
  const enqueueRigid = (r: number): void => {
    if (r >= 0 && activeRigidsFlag[r] === 0) {
      activeRigidsFlag[r] = 1;
      queue.push(r);
    }
  };
  const adj: number[][] = Array.from({ length: rigids.length }, () => []);
  for (const { meet: { a, b }, strikes } of met) {
    const ra: number = solids[a]!.rigid;
    const rb: number = solids[b]!.rigid;
    if (ra >= 0 && rb >= 0) {
      adj[ra]!.push(rb);
      adj[rb]!.push(ra);
    }
    if (strikes) {
      enqueueRigid(ra);
      enqueueRigid(rb);
    }
  }
  for (const { meet: { a, b }, strikes } of glued) {
    const ra: number = solids[a]!.rigid;
    const rb: number = solids[b]!.rigid;
    if (ra >= 0 && rb >= 0) {
      adj[ra]!.push(rb);
      adj[rb]!.push(ra);
    }
    if (strikes) {
      enqueueRigid(ra);
      enqueueRigid(rb);
    }
  }

  for (let j: number = 0; j < joints.length; ++j) {
    const joint = joints[j]!;
    if (joint.off) continue;
    if (joint.parent >= 0 && joint.child >= 0) {
      adj[joint.parent]!.push(joint.child);
      adj[joint.child]!.push(joint.parent);
    }
  }
  const activeHoldIndices: number[] = [];
  for (let hold: number = 0; hold < holds.length; ++hold) {
    const own = holds[hold]!;
    if (
      system.holds[hold]! < 0 ||
      own.over ||
      own.a.made ||
      own.b.made ||
      own.a.points.length > 0 ||
      own.b.points.length > 0
    )
      continue;
    activeHoldIndices.push(hold);
    if (own.a.rigid >= 0 && own.b.rigid >= 0) {
      adj[own.a.rigid]!.push(own.b.rigid);
      adj[own.b.rigid]!.push(own.a.rigid);
    }
  }
  for (let head: number = 0; head < queue.length; ++head) {
    const r: number = queue[head]!;
    const neighbors: readonly number[] = adj[r]!;
    for (let i: number = 0; i < neighbors.length; ++i)
      enqueueRigid(neighbors[i]!);
  }

  const inStruckComponent = ({ meet: { a, b }, strikes }: ILooseHit): boolean => {
    if (strikes) return true;
    const ra: number = solids[a]!.rigid;
    const rb: number = solids[b]!.rigid;
    return (
      (ra >= 0 && activeRigidsFlag[ra] === 1) ||
      (rb >= 0 && activeRigidsFlag[rb] === 1)
    );
  };
  const activeMet: readonly ILooseHit[] = met.filter(inStruckComponent);
  const activeGlued: readonly ILooseHit[] = glued.filter(inStruckComponent);
  if (activeMet.length === 0 && activeGlued.length === 0) {
    return {
      pushes: [],
      parted: [],
      dropped: [],
      strikes: [],
      state: {
        ...state,
        rigidsBefore: state.rigids,
        momentaBefore: state.momenta,
        turnsBefore: state.turns,
        step: 0,
        jumped: false,
      },
    };
  }

  const activeRigids: number[] = [];
  const rigidToLocal: Int32Array = new Int32Array(rigids.length).fill(-1);
  for (let r: number = 0; r < rigids.length; ++r) {
    if (activeRigidsFlag[r] === 1) {
      rigidToLocal[r] = activeRigids.length;
      activeRigids.push(r);
    }
  }

  // Group shifts by rigid in O(shifts.length) only for active rigids.
  const inner: Map<number, number[]> = new Map();
  for (let shift: number = 0; shift < shifts.length; ++shift) {
    const r: number = shifts[shift]!.rigid;
    if (activeRigidsFlag[r] !== 1) continue;
    let list = inner.get(r);
    if (list === undefined) {
      list = [];
      inner.set(r, list);
    }
    list.push(shift);
  }

  // Read only the movers referenced by colliding hits or active component joints/holds.
  let moverToLocal: Map<number, number> | undefined;
  const moverFrames: Float64Array[] = [];
  const moverBodies: number[] = [];
  const indexOfMover = (mover: number): number => {
    const known = moverToLocal?.get(mover);
    if (known !== undefined) return known;
    const local = moverFrames.length;
    moverFrames.push(readMover(movers[mover]!, null, second, "left"));
    moverBodies.push(movers[mover]!.body);
    moverToLocal ??= new Map();
    moverToLocal.set(mover, local);
    return local;
  };
  const localBodyOfMover = (mover: number): number => activeRigids.length + indexOfMover(mover);

  /** The side of an active rigid body, or that of a mover. What leads goes on as it was. */
  function sideOf(
    rigid: number,
    mover: number,
    shift: number,
  ): AutoMoviePhysicsImpact.ISide {
    if (rigid < 0)
      return { body: localBodyOfMover(mover), link: 0, answers: false };
    const ownShifts: readonly number[] | undefined = inner.get(rigid);
    return {
      body: rigidToLocal[rigid]!,
      link: rigids[rigid]!.shape.firm
        ? 0
        : shift < 0
          ? 1
          : 2 + (ownShifts ? ownShifts.indexOf(shift) : -1),
      answers: true,
    };
  }
  /** Speed at a place of the solid that touches there. */
  function speedAt(solid: number, place: readonly number[]): readonly number[] {
    const { rigid, shift } = solids[solid]!;
    if (rigid < 0) return readSpeed(moverFrames[indexOfMover(carriers[solid]!)]!, place);
    if (!rigids[rigid]!.shape.firm)
      return readSpeed(readRigidFrame(one, state.rigids, rigid, second, shift, "left"), place);
    return speedOf(
      state.rigids.subarray(STATE * rigid, STATE * (rigid + 1)),
      place,
    );
  }

  const touches: AutoMoviePhysicsImpact.ITouch[] = [];
  function approachAt(
    { a, b }: ILooseHit["meet"],
    place: readonly number[],
  ): readonly [number, number, number] {
    const [u, v]: readonly (readonly number[])[] = [a, b].map((solid) =>
      speedAt(solid, place),
    );
    return [u[0]! - v[0]!, u[1]! - v[1]!, u[2]! - v[2]!];
  }
  /** A side of a touch. One that the touch does not change goes on as it was, whatever else changes it. */
  function touchedSide(
    { a, b, rule: { still } }: ILooseHit["meet"],
    side: 0 | 1,
  ): AutoMoviePhysicsImpact.ISide {
    const solid: number = side === 0 ? a : b;
    const own: AutoMoviePhysicsImpact.ISide = sideOf(
      solids[solid]!.rigid,
      carriers[solid]!,
      solids[solid]!.shift,
    );
    return still === side ? { ...own, answers: false } : own;
  }
  for (const { meet, place, normal, strikes, spot: { slides } } of activeMet) {
    const { friction, sliding, restitution, stated, statement } = meet.rule;
    const approach: readonly number[] = approachAt(meet, place);
    const closes: number = normal.reduce(
      (sum, value, axis) => sum + value * approach[axis]!,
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
  const joins: { readonly join: AutoMoviePhysicsImpact.IJoin; readonly carrier: ICarrier; readonly childRigid: number; readonly holder: IHolder | null }[] = [];
  function tie(
    statement: number,
    carrier: ICarrier,
    childRigid: number,
    child: AutoMoviePhysicsImpact.ISide,
    place: ArrayLike<number>,
    rows: readonly (readonly number[])[],
    speeds: readonly number[] = [],
    holder: IHolder | null = null,
  ): void {
    joins.push({
      carrier,
      childRigid,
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
    if (
      activeRigidsFlag[joint.child] !== 1 &&
      (joint.parent < 0 || activeRigidsFlag[joint.parent] !== 1)
    )
      continue;
    const { base, link, reading: { closed } } = readHinge(
      one,
      joint,
      state.rigids,
      state.turns,
      second,
      "left",
    );
    tie(-1, [joint.parent, joint.mover, joint.shift], joint.child, sideOf(joint.child, -1, -1), link, closed.map((
      row,
    ) =>
      [...turnVector(base, { x: row[3]!, y: row[4]!, z: row[5]! }, 1), ...turnVector(base, { x: row[0]!, y: row[1]!, z: row[2]! }, 1)]), [], { type: "joint", number, breaks: joint.breaks });
  }
  /** How many of them are joints. */
  const hinged: number = joins.length;
  for (const hold of activeHoldIndices) {
    const { statement, a, b, directions, turns, rows, breaks } = holds[hold]!;
    if (
      (a.rigid < 0 || activeRigidsFlag[a.rigid] !== 1) &&
      (b.rigid < 0 || activeRigidsFlag[b.rigid] !== 1)
    )
      continue;
    const [first, firm]: readonly ILooseEnd[] = a.rigid >= 0 ? [a, b] : [b, a];
    const [near, far] = [
      readEnd(one, a, state.places, state.rigids, second, "left"),
      readEnd(one, b, state.places, state.rigids, second, "left"),
    ];
    const { frame } = far;
    const ways: readonly (readonly number[])[] = Array.from({ length: directions.length / 3 }, (
      _,
      row,
    ) =>
      [0, 0, 0, ...turnVector(frame!, { x: directions[3 * row]!, y: directions[3 * row + 1]!, z: directions[3 * row + 2]! }, 1)]);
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
      first.rigid,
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
  /** Number of the condition of the first thing that sticks. */
  const behind: number = joins.length;
  for (const { meet: { a, b, rule }, place } of activeGlued)
    tie(rule.statement, [solids[b]!.rigid, carriers[b]!, solids[b]!.shift], solids[a]!.rigid, sideOf(solids[a]!.rigid, -1, solids[a]!.shift), place, AXES.map((
      axis,
    ) => [0, 0, 0, ...axis]));

  const told: IFindingReport = report.open();
  const resolved: AutoMoviePhysicsImpact.IImpact = told.take(AutoMoviePhysicsImpact.resolve({
    second,
    bodies: [
      ...activeRigids.map((number): AutoMoviePhysicsImpact.IBody => {
        const own: Float64Array = state.rigids.subarray(STATE * number, STATE * (number + 1));
        const ownShifts: readonly number[] = inner.get(number) ?? [];
        return {
          body: rigids[number]!.body, root: "answers", freedoms: [],
          links: [
            { origin: vector(own, 0), centre: vector(own, 0), mass: rigids[number]!.mass, inertia: readMomentum(rigids[number]!, own, second).inertia, linear: vector(own, 7), angular: vector(own, 10, degrees) },
            ...(rigids[number]!.shape.firm ? [] : [-1, ...ownShifts].map((
              shift,
            ) => {
              const frame: Float64Array = readRigidFrame(one, state.rigids, number, second, shift, "left");
              return { origin: vector(frame, 0), centre: vector(frame, 0), mass: 0, inertia: new Float64Array(6), linear: vector(frame, 12), angular: vector(frame, 15, degrees) };
            })),
          ],
        };
      }),
      ...moverFrames.map((frame, local): AutoMoviePhysicsImpact.IBody => ({
        body: moverBodies[local]!, root: "keeps", freedoms: [],
        links: [{ origin: vector(frame, 0), centre: vector(frame, 0), mass: null, inertia: new Float64Array(6), linear: vector(frame, 12), angular: vector(frame, 15, degrees) }],
      })),
    ],
    touches, joins: joins.map(({ join }) => join), pushes: [],
  }));
  // Deduplicate repeated diagnostics for the same impact participants, constraints, and locations
  // without dropping a later distinct impact that shares only the same finding kind.
  const impactScope: string = [
    activeRigids.join(","),
    touches.map(({ statement, a, b }) => `${statement}:${a.body}.${a.link}-${b.body}.${b.link}`).join(";"),
    joins.map(({ join: { statement, a, b } }) => `${statement}:${a.body}.${a.link}-${b.body}.${b.link}`).join(";"),
    told.findings.map(({ kind, path, segments }) => `${kind}:${path}:${segments.join("/")}`).join(","),
  ].join("|");
  if (told.findings.length > 0 && report.once(`impact/${impactScope}`)) {
    const remapped = told.findings.map((finding) => {
      if (finding.segments[0] === "bodies" && typeof finding.segments[1] === "number") {
        const local: number = finding.segments[1];
        if (local >= 0 && local < activeRigids.length) {
          const globalBody: number = rigids[activeRigids[local]!]!.body;
          if (globalBody !== local)
            return {
              ...finding,
              segments: ["bodies", globalBody, ...finding.segments.slice(2)],
            };
        }
      }
      return finding;
    });
    report.join({ ...told, findings: remapped });
  }

  const after: Float64Array = state.rigids.slice();
  const momenta: Float64Array = state.momenta.slice();
  for (let local: number = 0; local < activeRigids.length; ++local) {
    const number: number = activeRigids[local]!;
    const { linear, angular } = resolved.bodies[local]!;
    const base: number = STATE * number;
    after[base + 7] = linear.x;
    after[base + 8] = linear.y;
    after[base + 9] = linear.z;
    after[base + 10] = angular.x / degrees;
    after[base + 11] = angular.y / degrees;
    after[base + 12] = angular.z / degrees;
    momenta.set(
      readMomentum(rigids[number]!, after.subarray(base, base + STATE), second).values,
      MOMENTA * number,
    );
  }
  const impulses: readonly (readonly [number, number, number])[] = resolved.touches.map(
    ({ impulse: { x, y, z } }) => [x, y, z],
  );
  /** What a condition does to its carrier: a moment at its place, then a force, newton seconds. */
  function pushOf(index: number): readonly number[] {
    const { rows } = joins[index]!.join;
    return [0, 1, 2, 3, 4, 5].map((k) =>
      resolved.joins[index]!.reduce(
        (sum, value, row) => sum - value * rows[6 * row + k]!,
        0,
      ),
    );
  }
  const pushes: readonly ILooseLoad[] = [
    ...activeMet.flatMap(({ meet, place: point }, index): readonly ILooseLoad[] => {
      const [x, y, z] = impulses[index]!;
      return shareLoad(one, meet, { force: [-x, -y, -z], point });
    }),
    // Joints come first among them.
    ...joins.slice(hinged).flatMap((
      { join: { statement, point }, carrier: [rigid, mover], childRigid },
      index,
    ): readonly ILooseLoad[] => {
      const [u, v, w, x, y, z]: readonly number[] = pushOf(hinged + index);
      const place: readonly [number, number, number] = [point.x, point.y, point.z];
      return [
        { statement, mover, rigid, force: [x, y, z], moment: [u, v, w], point: place },
        { statement, mover: -1, rigid: childRigid, force: [-x, -y, -z], moment: [-u, -v, -w], point: place },
      ];
    }),
  ];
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
      ...activeMet.map((hit, index) => ({ hit, impulse: impulses[index]! })),
      // The rows of what sticks are the axes of the world, and its pull acts against them on the carrier.
      ...activeGlued.map((hit, index) => {
        const [x, y, z] = resolved.joins[behind + index]!;
        return { hit, impulse: [-x, -y, -z] as const };
      }),
    ].flatMap(({ hit: { meet, place, normal, strikes }, impulse }) =>
      strikes || impulse[0] !== 0 || impulse[1] !== 0 || impulse[2] !== 0
        ? [{ meet, place, normal, approach: approachAt(meet, place), impulse }]
        : [],
    ),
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

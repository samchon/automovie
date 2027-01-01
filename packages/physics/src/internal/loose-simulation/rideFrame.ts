import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IFlightWay } from "../free-flight/IFlightWay";
import { STATE } from "../free-flight/STATE";
import { cutWay } from "../free-flight/cutWay";
import { rideSolid } from "../free-flight/rideSolid";
import { prepareSupportRegion } from "../support-region/prepareSupportRegion";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseFrame } from "./ILooseFrame";
import type { ILooseGap } from "./ILooseGap";
import type { ILooseHit } from "./ILooseHit";
import type { ILooseLoad } from "./ILooseLoad";
import type { ILooseMeet } from "./ILooseMeet";
import type { ILooseNear } from "./ILooseNear";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import type { ILooseStep } from "./ILooseStep";
import { SETTLED } from "./SETTLED";
import { WAY_SHARE } from "./WAY_SHARE";
import { boundFlown } from "./boundFlown";
import { countWayWork } from "./countWayWork";
import { isSoft } from "./isSoft";
import { listNearPairs } from "./listNearPairs";
import { prepareNearing } from "./prepareNearing";
import { prepareRideReads } from "./prepareRideReads";
import { pressesWithin } from "./pressesWithin";
import { reachesOthers } from "./reachesOthers";
import { readMeets } from "./readMeets";
import { readMomenta } from "./readMomenta";
import { readMomentum } from "./readMomentum";
import { readMover } from "./readMover";
import { readRigidFrame } from "./readRigidFrame";
import { readSpeed } from "./readSpeed";
import { sampleState } from "./sampleState";
import { shareLoad } from "./shareLoad";
import { standsWithin } from "./standsWithin";
import { tellGuesses } from "./tellGuesses";

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/**
 * Carry free bodies along with what bears them, as long as it can.
 *
 * A body that moves as its carrier does stays at its place there while the touch gives every force
 * that the movement of the carrier asks for. Then its movement is that of the carrier, where small
 * steps would shake it by the give of the touch.
 *
 * The force and the moment follow from the momentum that the body gains. Each touch gives a force
 * within its friction cone, and all of them together have to give both at the begin and at the end of
 * every piece. On a carrier that does not turn the force changes evenly within a piece, and what the
 * touches can give has no gaps, so both ends prove the whole piece. A carrier that turns is cut as
 * finely as its cubics are.
 *
 * This is the law of Newton and Euler for the wanted movement, whose force and moment have to lie among
 * those that the touches can give by the friction of Coulomb.
 *
 * @param from The state at the begin.
 * @param budget Operations that are left. They are counted down.
 * @returns `null` when a body moves otherwise than what it touches, touches more than one part, is near
 *   something with another movement, or would slide, tip or lift off. Then the stretch is flown or stepped.
 * @reference Hirukawa, Hattori, Harada, Kajita, Kaneko, Kanehiro, Fujiwara and Morisawa, A universal
 *   stability criterion of the foot contact of legged robots, ICRA 2006: a touch lasts while the wrench of
 *   weight and inertia lies in the cone of the wrenches that the contacts give.
 */
export function rideFrame(
  one: ILooseCase,
  span: ILooseSpan,
  from: ILooseState,
  start: number,
  end: number,
  budget: { left: number },
): ILooseFrame | null {
  const { masses, rigids, joints, solids, movers, carriers, distance, angle } = one;
  if (
    rigids.length === 0 ||
    masses.length > 0 ||
    joints.some(({ off }) => off === null) ||
    span.system.holds.some((node) => node >= 0) ||
    (start === span.start && span.pushes.length > 0) ||
    span.outside.some((outside) => outside !== null) ||
    one.shifts.some(({ move }) => !standsWithin(move, start, end)) ||
    rigids.some(({ shape }) => !shape.stands(start, end))
  )
    return null;

  const leads: readonly Float64Array[] = movers.map((mover) =>
    readMover(mover, null, start, "right"),
  );
  /** Whether a rigid body already moves as a mover does, up to a way that counts as none in this time. */
  function follows(rigid: number, mover: number): boolean {
    const own: Float64Array = from.rigids.subarray(
      STATE * rigid,
      STATE * (rigid + 1),
    );
    const to: readonly number[] = readSpeed(leads[mover], own);
    const [goes, turns]: readonly number[] = [
      [own[7] - to[0], own[8] - to[1], own[9] - to[2]],
      [own[10] - leads[mover][15], own[11] - leads[mover][16], own[12] - leads[mover][17]],
    ].map(([x, y, z]) => Math.sqrt(x * x + y * y + z * z));
    return (goes +
      rigids[rigid].reach * turns) * (end -
      start) <=
      SETTLED * distance;
  }
  if (
    rigids.some((_, rigid) => !movers.some((_, mover) => follows(rigid, mover)))
  )
    return null;

  const frames: readonly Float64Array[] = solids.map(({ rigid, shift }, solid) =>
    (rigid < 0 ? leads[carriers[solid]] : readRigidFrame(one, from.rigids, rigid, start, shift)));
  const listed: ReturnType<typeof listNearPairs> = listNearPairs(one, span, from, frames, start, end - start);
  const { meets, poses } = listed;
  const gaps: readonly ILooseGap[] = meets.filter(
    ({ meet: { rule } }) => rule.kind !== "passes" || rule.resists > 0,
  );
  const cost: number = countWayWork(
    span.meets.length,
    rigids.length,
    gaps.length,
  );
  if (budget.left < cost) return null;
  const near: readonly ILooseNear[] = poses
    ? readMeets(one, gaps, poses, from.spots)
    : [];
  // One pass over what is near hands each touch to the bodies on its two sides, in order.
  const touching: ITouch[][] = rigids.map(() => []);
  for (const { meet, contacts } of near) {
    const kept = contacts.filter(({ depth }) => depth >= -SETTLED * distance);
    if (kept.length === 0) continue;
    const [first, second]: readonly number[] = [solids[meet.a].rigid, solids[meet.b].rigid];
    const touch: ITouch = { meet, contacts: kept };
    if (first >= 0) touching[first].push(touch);
    if (second >= 0 && second !== first) touching[second].push(touch);
  }
  const seats: readonly (ISeat | null)[] = touching.map((own, rigid) => {
    if (own.length === 0) return null;
    const [{ meet: first }] = own;
    const mover: number = carriers[first.b];
    // Which part bears how much of the load is open as soon as several of them touch the body.
    return mover >= 0 && follows(rigid, mover) && own.every((
      { meet: { a, b, rule } },
    ) =>
      rule.kind === "meets" && !isSoft(rule) && rule.still !== 0 && rule.still === first.rule.still &&
      rule.statement === first.rule.statement && carriers[b] === mover && !from.loosed.has(a * solids.length + b) &&
      solids[a].rigid === rigid && solids[a].part.link === solids[first.a].part.link)
      ? { mover, touches: own }
      : null;
  });
  const laid: readonly ISeat[] = seats.flatMap((seat) => (seat ? [seat] : []));
  if (laid.length < rigids.length) return null;
  const still: readonly boolean[] = movers.map(({ move }) =>
    standsWithin(move, start, end),
  );
  function moverOf(solid: number): number {
    return solids[solid].rigid < 0
      ? carriers[solid]
      : laid[solids[solid].rigid].mover;
  }
  /** Whether both sides can come nearer. What goes along with the body keeps its distance. */
  function isApart({ a, b }: ILooseMeet): boolean {
    const [first, second]: readonly number[] = [moverOf(a), moverOf(b)];
    return first !== second && !(still[first] && still[second]);
  }
  if (near.some(({ meet }) => isApart(meet))) return null;

  const ways: readonly IFlightWay[] = laid.map(({ mover }, rigid) =>
    keepPose(
      one,
      mover,
      from.rigids.slice(STATE * rigid, STATE * (rigid + 1)),
      start,
      end,
    ),
  );
  // Check interior knots of each carrier curve for pose or velocity discontinuities.
  // A rigid body carried by friction cannot follow an instantaneous jump across a knot.
  for (let rigid: number = 0; rigid < laid.length; ++rigid) {
    const way: IFlightWay = ways[rigid]!;
    if (way.knots.length === 0) continue;
    const { move } = movers[laid[rigid]!.mover]!;
    const reach: number = rigids[rigid]!.reach;
    if (
      hasKnotJump(one, move.place, way.knots, SETTLED * distance, (SETTLED * distance) / Math.max(end - start, 1e-12)) ||
      hasKnotJump(
        one,
        move.attitude,
        way.knots,
        SETTLED * angle,
        (SETTLED * distance) / Math.max((end - start) * Math.max(reach, 1e-12), 1e-12),
      )
    )
      return null;
  }
  // The speeds at the begin told what is near. A carrier that gains speed on the way may bring its load to something else.
  if (meets.length < span.meets.length) {
    const nearing: number = prepareNearing(one, from, start, end, { first: 0, last: 0, rigids: true })({
      places: from.places,
      speeds: null,
      rigids: from.rigids,
      flown: ways.map((way, rigid) => boundFlown([way], rigids[rigid]!.reach)),
    });
    const others: ILooseSpan = { ...span, meets: span.meets.filter(isApart) };
    if (reachesOthers(one, others, from, frames, start, end - start, listed, nearing)) return null;
  }
  const marks: readonly number[] = [
    ...new Set(ways.flatMap((way, rigid) =>
      cutWay(rigids[rigid].shape, way, WAY_SHARE * distance, WAY_SHARE * angle),
    )),
  ].sort((a, b) => a - b);
  const pieces: (readonly IBorne[])[] = [];
  const readers = laid.map(({ touches }, rigid) =>
    bearRide(one, rigid, touches, ways[rigid]),
  );
  for (let piece: number = 1; piece < marks.length; ++piece) {
    one.work?.debit("operations", readers.length);
    const borne: readonly (IBorne | null)[] = readers.map((read) =>
      read(marks[piece - 1], marks[piece]),
    );
    const all: readonly IBorne[] = borne.flatMap((own) => (own ? [own] : []));
    if (all.length < rigids.length) return null;
    pieces.push(all);
  }
  budget.left -= cost;

  // On fixed supports the force balances gravity throughout the piece.
  // Transport that constant load with trapezoidal position weights. Any
  // incoming velocity left by the preceding solve still counts as drift.
  const stationary = laid.every(({ mover }) => still[mover]);
  const steps: readonly ILooseStep[] = pieces.map((
    borne,
    piece,
  ): ILooseStep => {
    const second: number = marks[piece + 1];
    const length = second - marks[piece];
    const now: Float64Array = new Float64Array(from.rigids.length);
    for (const [rigid, { state }] of borne.entries())
      now.set(state, STATE * rigid);
    const momenta: Float64Array = readMomenta(rigids, now, second);
    return {
      second,
      length,
      ...(stationary ? { balance: { far: 0, reach: length / 2, rate: length } } : {}),
      state: {
        ...from,
        rigids: now,
        rigidsBefore: now,
        momenta,
        momentaBefore: momenta,
        step: 0,
        jumped: false,
      },
      touches: [],
      laps: [],
      unlapped: [],
      hits: borne.flatMap(({ hits }) => hits),
      strikes: [],
      loads: borne.flatMap(({ loads }) => loads),
      pushes: [],
      left: 0,
      way: 0,
      missed: 0,
      depth: 0,
      parted: [],
      dropped: [],
      snapped: [],
      loosened: [],
      freed: [],
    };
  });
  for (const step of steps) tellGuesses(one, step);
  return {
    start,
    end,
    count: steps.length,
    steps,
    cases: steps.map(() => one),
    cuts: [],
    growth: null,
    one,
    span,
    // What overlapped at the begin goes along as deep as it was.
    depth: from.spots.reduce((most, { sunk }) => Math.max(most, sunk), 0),
    fault: null,
    state: steps[steps.length - 1].state,
    states: [
      sampleState(one, from, start, "right"),
      ...steps.map(({ state, second }) => sampleState(one, state, second, "left")),
    ],
  };
}

/** Points of one pair of solids that touch. */
type ITouch = Pick<ILooseNear, "meet" | "contacts">;

/** Where a rigid body stays. */
interface ISeat {
  readonly mover: number;
  readonly touches: readonly ITouch[];
}

/** What bears a body in one piece of time. */
interface IBorne {
  /** Its thirteen numbers at the end. */
  readonly state: Float64Array;
  readonly hits: readonly ILooseHit[];
  readonly loads: readonly ILooseLoad[];
}

/**
 * Give the movement of a body that stays at one place of a mover.
 *
 * What the mover keeps is kept bit by bit, so that no rounding of a frame looks like a movement.
 */
function keepPose(
  { movers }: ILooseCase,
  mover: number,
  own: Float64Array,
  start: number,
  end: number,
): IFlightWay {
  const { move } = movers[mover];
  // The mover's curves are asked for once for the cuts, the bounds and the still checks.
  const curves = { place: move.place, attitude: move.attitude };
  const way: IFlightWay = rideSolid(curves, own, start, end);
  const turns: boolean = !way.cubicCentre;
  const goes: boolean = turns || !standsWithin(curves.place, start, end);
  // Request-local sample cache shared across cutWay and bearRide on certified C1-continuous spans.
  const cached: Map<number, Float64Array> = new Map();
  return {
    ...way,
    // Without a turn the pieces of the mover are cubics of the body as well.
    step: turns ? way.step : Infinity,
    read: (second, out, side): void => {
      if (side === undefined) {
        const hit: Float64Array | undefined = cached.get(second);
        if (hit) {
          out.set(hit);
          return;
        }
        way.read(second, out, side);
        if (!turns) out.set(own.subarray(3, 7), 3);
        if (!goes) out.set(own.subarray(0, 3), 0);
        cached.set(second, out.slice());
        return;
      }
      way.read(second, out, side);
      if (!turns) out.set(own.subarray(3, 7), 3);
      if (!goes) out.set(own.subarray(0, 3), 0);
    },
  };
}

/** Read the actual pass boundary, including the rise and terminal value of a repeated curve. */
function hasKnotJump(
  { work }: ILooseCase,
  curve: IAutoMovieStagedCurve,
  knots: readonly number[],
  valueTol: number,
  rateTol: number,
): boolean {
  const { width } = curve;
  const release = work?.reserve(4 * width * Float64Array.BYTES_PER_ELEMENT);
  try {
    const left = new Float64Array(4 * width);
    const before = left.subarray(width);
    const right = left.subarray(2 * width);
    const after = left.subarray(3 * width);
    for (const second of knots) {
      work?.debit("operations", 2);
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, "left", left, before);
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, "right", right, after);
      let dot = 0;
      if (width === 4)
        for (let i = 0; i < width; ++i) dot += left[i] * right[i];
      const sign = dot < 0 ? -1 : 1;
      for (let i = 0; i < width; ++i)
        if (Math.abs(sign * right[i] - left[i]) > valueTol || Math.abs(sign * after[i] - before[i]) > rateTol)
          return true;
    }
    return false;
  } finally {
    release?.();
  }
}

/**
 * Prepare a reader of what the touches of a body give it between two seconds of its ride.
 *
 * The points stay where they are on the body, so all is told in the axes that it has at the begin,
 * turned until the first force points along y.
 *
 * @returns A reader that gives `null` where they cannot give it.
 */
function bearRide(
  one: ILooseCase,
  rigid: number,
  touches: readonly ITouch[],
  way: IFlightWay,
): (start: number, end: number) => IBorne | null {
  const { rigids, distance, props: { gravity } } = one;
  const { mass } = rigids[rigid];
  function read(second: number): Float64Array {
    const out: Float64Array = new Float64Array(STATE);
    way.read(second, out);
    return out;
  }
  /** What the touches have to give at the begin, at the end and in the mean of a piece, from three sampled states. */
  function askWithMid(
    start: number,
    end: number,
    first: Float64Array,
    middleState: Float64Array,
    last: Float64Array,
  ): readonly IWrench[] {
    const seconds: number = end - start;
    const middle: number = (start + end) / 2;
    const rows: readonly (readonly number[])[] = [
      [start, first] as const, [middle, middleState] as const, [end, last] as const,
    ].map(([second, state]) => [
      mass * state[7], mass * state[8], mass * state[9],
      ...readMomentum(rigids[rigid], state, second).values,
    ]);
    return [[-3, 4, -1], [1, -4, 3], [-1, 0, 1]].map((shares) => {
      const [x, y, z, u, v, w]: readonly number[] = rows[0].map(
        (_, k) => shares.reduce((sum, share, row) => sum + share * rows[row][k], 0) / seconds,
      );
      return {
        force: {
          x: x - mass * gravity.x,
          y: y - mass * gravity.y,
          z: z - mass * gravity.z,
        },
        moment: { x: u, y: v, z: w },
      };
    });
  }

  const begun: Float64Array = read(way.start);
  const centre: IAutoMovieVector3 = { x: begun[0], y: begun[1], z: begun[2] };
  const back: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.inverse(turnOf(begun));
  const list = touches.flatMap(({ contacts, meet: { rule } }) =>
    contacts.map(({ place: [x, y, z], normal: [u, v, w] }) => ({
      point: AutoMovieGeometryVector3.subtract({ x, y, z }, centre),
      normal: { x: -u, y: -v, z: -w },
      friction: rule.friction,
      pull: 0,
    })),
  );
  const stop: number = way.knots[0] ?? way.end;
  const stopState: Float64Array = read(stop);
  const stopMid: number = (way.start + stop) / 2;
  const stopMidState: Float64Array = read(stopMid);
  const stopWrenches: readonly IWrench[] = askWithMid(
    way.start,
    stop,
    begun,
    stopMidState,
    stopState,
  );
  const upright: IAutoMovieQuaternion = AutoMovieGeometryMath.rotationBetween(
    stopWrenches[0]!.force,
    UP,
  );
  const contacts = list.map((contact) => ({
    ...contact,
    point: AutoMovieGeometryQuaternion.rotateVector(upright, contact.point),
    normal: AutoMovieGeometryQuaternion.rotateVector(upright, contact.normal),
  }));
  const middle: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
    contacts.reduce((sum, { point }) => AutoMovieGeometryVector3.add(sum, point), {
      x: 0,
      y: 0,
      z: 0,
    }),
    1 / contacts.length,
  );
  const facing: IAutoMovieVector3 = contacts.reduce(
    (sum, { normal }) => AutoMovieGeometryVector3.add(sum, normal),
    { x: 0, y: 0, z: 0 },
  );
  // Prepare one 2D common-plane support hull when all contacts share a common normal,
  // lie on one plane within tolerance, have zero pull, and span a non-degenerate polygon (#8097).
  const commonPlane: ICommonPlaneSupport | null = prepareCommonPlaneSupport(
    contacts,
    SETTLED * distance,
  );
  let region: ReturnType<typeof prepareSupportRegion> | null = null;
  const sample = prepareRideReads(read, [[way.start, begun], [stop, stopState], [stopMid, stopMidState]]);

  return (start, end) => {
    const { first: startState, last: state, middle: readMiddle } = sample(start, end);
    const wrenches: readonly IWrench[] =
      start === way.start && end === stop
        ? stopWrenches
        : askWithMid(start, end, startState, readMiddle(), state);
    // The end and mean wrenches use the same carrier orientation.
    const endTurn = AutoMovieGeometryQuaternion.multiply(
      upright,
      AutoMovieGeometryQuaternion.inverse(AutoMovieGeometryQuaternion.multiply(turnOf(state), back)),
    );
    const [first, last, mean] = wrenches.map(
      ({ force, moment }, at): ILine => {
        const turn: IAutoMovieQuaternion = at === 0 ? AutoMovieGeometryQuaternion.multiply(
          upright,
          AutoMovieGeometryQuaternion.inverse(
            AutoMovieGeometryQuaternion.multiply(turnOf(startState), back),
          ),
        ) : endTurn;
        return lineOf(
          turn,
          AutoMovieGeometryQuaternion.rotateVector(turn, force),
          AutoMovieGeometryQuaternion.rotateVector(turn, moment),
        );
      },
    );
    for (const { force, point, twist } of [first, last]) {
      if (force.y <= 0) return null;
      if (
        commonPlane !== null
          ? commonPlaneContains(commonPlane, force, point, twist, SETTLED * distance)
          : pressesWithin(contacts, { force, point, twist }, SETTLED * distance)
      )
        continue;
      region ??= prepareSupportRegion({ contacts, tolerance: distance });
      const room = region(force, twist);
      if (
        !room.success ||
        room.edges.some(({ normal, offset }) => AutoMovieGeometryVector3.dot(normal, point) > offset + SETTLED * distance)
      )
        return null;
    }
    const { force, twist, turn } = mean;
    const away: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.inverse(turn);
    const square: number = AutoMovieGeometryVector3.dot(force, force);
    // The force acts where its line meets the surface of the touch. Points that face each other have no
    // common surface, and the nearest place to all of them stands for it.
    const across: IAutoMovieVector3 = AutoMovieGeometryVector3.dot(force, facing) > 0
      ? facing
      : force;
    const spot: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(away, AutoMovieGeometryVector3.addScaled(
      mean.point,
      force,
      AutoMovieGeometryVector3.dot(AutoMovieGeometryVector3.subtract(middle, mean.point), across) / AutoMovieGeometryVector3.dot(force, across),
    ));
    const place: readonly [number, number, number] = [
      state[0] + spot.x,
      state[1] + spot.y,
      state[2] + spot.z,
    ];
    const push: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(away, force);
    const spin: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
      push,
      twist / Math.sqrt(square),
    );
    const share: number = 1 / touches.length;
    const toWorld = AutoMovieGeometryQuaternion.multiply(away, upright);
    return {
      state,
      // All pairs belong to the same two parts, for which only their sum counts.
      hits: touches.map(({ meet, contacts: [{ id, normal }] }): ILooseHit => {
        const { x, y, z } = AutoMovieGeometryQuaternion.rotateVector(
          toWorld,
          { x: normal[0], y: normal[1], z: normal[2] },
        );
        return {
          meet,
          depth: 0,
          sinks: 0,
          first: 0,
          force: [share * push.x, share * push.y, share * push.z],
          place,
          normal: [x, y, z],
          approach: [0, 0, 0],
          spot: { a: meet.a, b: meet.b, id, kind: "touches", slip: [0, 0, 0], foot: [0, 0, 0], sunk: 0, slides: false },
          strikes: false,
          turns: false,
        };
      }),
      loads: shareLoad(one, touches[0].meet, {
        force: [push.x, push.y, push.z],
        moment: [spin.x, spin.y, spin.z],
        point: place,
      }),
    };
  };
}

/** What the touches have to give, newtons and newton metres about the centre of mass. */
interface IWrench {
  readonly force: IAutoMovieVector3;
  readonly moment: IAutoMovieVector3;
}

/** The same as one force along a line and a twist about that line. */
interface ILine {
  /** From the world into the axes in which the touches stand. */
  readonly turn: IAutoMovieQuaternion;
  readonly force: IAutoMovieVector3;

  /** A place of the line, from the centre of mass. */
  readonly point: IAutoMovieVector3;
  readonly twist: number;
}

function lineOf(
  turn: IAutoMovieQuaternion,
  force: IAutoMovieVector3,
  moment: IAutoMovieVector3,
): ILine {
  const square: number = AutoMovieGeometryVector3.dot(force, force) || 1;
  return {
    turn,
    force,
    point: AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.cross(force, moment), 1 / square),
    twist: AutoMovieGeometryVector3.dot(force, moment) / Math.sqrt(square),
  };
}

function turnOf([, , , x, y, z, w]: Float64Array): IAutoMovieQuaternion {
  return { x, y, z, w };
}

/** Precomputed 2D convex support hull for coplanar contacts sharing a unit normal and zero pull (#8097). */
interface ICommonPlaneSupport {
  readonly origin: IAutoMovieVector3;
  readonly normal: IAutoMovieVector3;
  readonly turn: IAutoMovieQuaternion;
  readonly minFriction: number;
  readonly hull: readonly IAutoMovieVector3[];
}

function prepareCommonPlaneSupport(
  contacts: readonly {
    readonly point: IAutoMovieVector3;
    readonly normal: IAutoMovieVector3;
    readonly friction: number;
    readonly pull: number;
  }[],
  planeTolerance: number,
): ICommonPlaneSupport | null {
  if (contacts.length < 3) return null;
  const first = contacts[0]!;
  const n0: IAutoMovieVector3 = first.normal;
  const n0LenSq: number = AutoMovieGeometryVector3.dot(n0, n0);
  if (n0LenSq <= 0) return null;
  const invN0: number = 1 / Math.sqrt(n0LenSq);
  const unitNormal: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(n0, invN0);
  const origin: IAutoMovieVector3 = first.point;
  let minFriction: number = Infinity;
  for (let i: number = 0; i < contacts.length; ++i) {
    const c = contacts[i]!;
    if (c.pull !== 0) return null;
    const lenSq: number = AutoMovieGeometryVector3.dot(c.normal, c.normal);
    if (lenSq <= 0) return null;
    const cosAngle: number = AutoMovieGeometryVector3.dot(c.normal, unitNormal) / Math.sqrt(lenSq);
    if (cosAngle < 1 - 1e-9) return null;
    const heightDiff: number = Math.abs(
      AutoMovieGeometryVector3.dot(AutoMovieGeometryVector3.subtract(c.point, origin), unitNormal),
    );
    if (heightDiff > planeTolerance) return null;
    if (c.friction < minFriction) minFriction = c.friction;
  }
  const turn: IAutoMovieQuaternion = AutoMovieGeometryMath.rotationBetween(unitNormal, UP);
  const hull: readonly IAutoMovieVector3[] = AutoMovieGeometryMath.prepareConvexHull2D()(
    contacts.map((c) => AutoMovieGeometryQuaternion.rotateVector(turn, AutoMovieGeometryVector3.subtract(c.point, origin))),
  );
  if (hull.length < 3) return null;
  return { origin, normal: unitNormal, turn, minFriction, hull };
}

function commonPlaneContains(
  { origin, normal, turn, minFriction, hull }: ICommonPlaneSupport,
  force: IAutoMovieVector3,
  point: IAutoMovieVector3,
  twist: number,
  near: number,
): boolean {
  const square: number = AutoMovieGeometryVector3.dot(force, force);
  if (square === 0 || twist * twist > near * near * square) return false;
  const presses: number = AutoMovieGeometryVector3.dot(force, normal);
  if (presses <= 0 || square > (1 + minFriction * minFriction) * presses * presses)
    return false;
  // Intersect the line of action `point + s * force` with the common contact plane.
  const s: number = AutoMovieGeometryVector3.dot(AutoMovieGeometryVector3.subtract(origin, point), normal) / presses;
  const hitLocal: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
    turn,
    AutoMovieGeometryVector3.subtract(AutoMovieGeometryVector3.addScaled(point, force, s), origin),
  );
  let least: number = Infinity;
  let most: number = -Infinity;
  for (let i: number = 0; i < hull.length; ++i) {
    const corner: IAutoMovieVector3 = hull[i]!;
    const next: IAutoMovieVector3 = hull[(i + 1) % hull.length]!;
    const side: number =
      (next.x - corner.x) * (hitLocal.z - corner.z) -
      (next.z - corner.z) * (hitLocal.x - corner.x);
    if (side < least) least = side;
    if (side > most) most = side;
  }
  return least > 0 || most < 0;
}

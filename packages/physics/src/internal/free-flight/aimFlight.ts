import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRotationOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMoviePhysicsFlight } from "../../services/AutoMoviePhysicsFlight";
import type { IFindingReport } from "../findings/IFindingReport";
import type { IFlightAim } from "./IFlightAim";
import type { IFlightCase } from "./IFlightCase";
import type { IFlightTime } from "./IFlightTime";
import type { IFlightWay } from "./IFlightWay";
import { STATE } from "./STATE";
import { chooseSpeed } from "./chooseSpeed";
import { fallFreely } from "./fallFreely";
import { findPass } from "./findPass";
import { prepareAiming } from "./prepareAiming";
import { prepareArc } from "./prepareArc";
import { readFlyingRoot } from "./readFlyingRoot";
import { readTop } from "./readTop";
import { slowestPass } from "./slowestPass";
import { timePass } from "./timePass";
import { timeShot } from "./timeShot";
import { writeRoot } from "./writeRoot";

/**
 * Find how a body has to leave so that its wishes come true.
 *
 * It flies the parabola through its begin and its place, and turns evenly from its attitude at the begin to the
 * stated one, by the shortest way and the stated whole turns. Forces beside the weight carry it off that
 * way. What it then misses corrects the way at which it is aimed, until the miss is within the tolerance.
 *
 * What is left open takes the slowest begin of the parabola. Of several places with a second the first in the list is
 * aimed at. Whether everything is met is judged on the finished flight.
 *
 * Of wishes that contradict each other the first in the text counts, and the others are told.
 *
 * @param asked The wishes, none of them at or before the begin.
 * @param begins Second at which it leaves.
 */
export function aimFlight(
  given: IFlightCase,
  start: AutoMoviePhysicsFlight.IState,
  asked: readonly AutoMoviePhysicsFlight.IWish[],
  begins: number,
): IFlightAim {
  const { report, need, body, gravity, outside, distance, angle, near } = given;
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const vector = (from: ArrayLike<number>, at: number): IAutoMovieVector3 => ({
    x: from[at],
    y: from[at + 1],
    z: from[at + 2],
  });
  const fall: IAutoMovieVector3 = given.fall ?? gravity;
  const weight: number = AutoMovieGeometryVector3.length(fall);
  const up: IAutoMovieVector3 = weight === 0
    ? zero
    : AutoMovieGeometryVector3.scale(fall, -1 / weight);

  /** The bounds of a stated speed. */
  let [slow, fast]: [number, number] = [0, Infinity];
  const wishes: readonly AutoMoviePhysicsFlight.IWish[] = asked.filter(
    (wish) => {
      if (wish.type === "height" && weight === 0) {
        report.tell(
          "conflict",
          [wish.statement],
          "a weight",
          `Statement ${wish.statement} asks for a highest place, and nothing pulls the body down. It is left out.`,
          "State its speed or a place.",
          [wish.statement],
        );
        return false;
      }
      if (wish.type !== "speed") return true;
      if (Math.max(slow, wish.least) > Math.min(fast, wish.most)) {
        report.tell(
          "conflict",
          [wish.statement, slow, fast],
          `a speed from ${slow} to ${fast} metres per second`,
          `Statement ${wish.statement} asks for a speed from ${wish.least} to ${wish.most} metres per second, which no speed does that the statements before it admit. It is left out.`,
          "Drop one of the speeds, or widen it.",
          [wish.statement],
        );
        return false;
      }
      [slow, fast] = [Math.max(slow, wish.least), Math.min(fast, wish.most)];
      return true;
    },
  );
  if (outside) need("inertia");

  // The turn from the begin to the stated attitude: the shortest one, and whole ones about the stated axis.
  const attitude: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.normalize(start.attitude);
  const turned = start.turning
    ? undefined
    : wishes.find((wish) => wish.type === "attitude");
  let target: IAutoMovieQuaternion = attitude;
  if (turned) {
    const own: Float64Array = new Float64Array(4);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(turned.at, turned.second, "left", own);
    target =
      AutoMovieGeometryQuaternion.normalize({ x: own[0], y: own[1], z: own[2], w: own[3] });
  }
  const short: IAutoMovieVector3 = turned
    ? AutoMovieGeometryRotationOperations.rotationVectorLog(
        AutoMovieGeometryQuaternion.multiply(target, AutoMovieGeometryQuaternion.inverse(attitude)),
      )
    : zero;
  const whole: IAutoMovieVector3 = turned?.turns
    ? AutoMovieGeometryVector3.scale(turned.turns.axis, 2 * Math.PI * turned.turns.count)
    : zero;

  const places = wishes.filter((wish) => wish.type === "place");
  const timed = places.find(({ second }) => second !== null);
  const aims: boolean = places.length > 0;
  const last: AutoMoviePhysicsFlight.IWishPlace = timed ??
    places[places.length - 1];
  const closed: boolean = start.velocity !== null;
  const passing: AutoMoviePhysicsFlight.IWishPlace | null = timed || closed || places.length < 2
    ? null
    : places[places.length - 2];
  // On the way over a touch the speed is another one than that of the straight flight, so what is stated of it is judged at the end.
  const bounces: boolean = aims &&
    !closed &&
    wishes.some(({ type }) => type === "touch");
  const others: readonly AutoMoviePhysicsFlight.IWish[] = bounces
    ? []
    : wishes.filter(
        ({ type }) => type === "speed" || type === "height" || type === "direction",
      );
  const height = others.find((wish) => wish.type === "height");

  /** What is added to each aim to make up for what the forces do. */
  let carry = { place: zero, pass: zero, turn: zero, height: 0 };
  const correct = prepareAiming([
    ...Array.from({ length: 7 }, () => 1 / distance),
    1 / angle,
    1 / angle,
    1 / angle,
  ]);
  /** The begin about the centre of mass, and how the axis of its turning is turned. */
  const launch = (speed: IAutoMovieVector3): ILaunch => {
    const back: number = turned ? 1 / (turned.second - begins) : 0;
    const rest: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
      AutoMovieGeometryVector3.add(short, carry.turn),
      back,
    );
    const { x: a, y: b, z: c }: IAutoMovieVector3 = start.turning
      ? AutoMovieGeometryVector3.scale(start.turning, AutoMovieGeometryMath.radians(1))
      : AutoMovieGeometryVector3.addScaled(rest, whole, back);
    const { x, y, z } = start.place;
    const { x: u, y: v, z: w }: IAutoMovieVector3 = start.velocity ?? zero;
    const state: Float64Array = writeRoot(
      body,
      begins,
      Float64Array.of(
        x,
        y,
        z,
        attitude.x,
        attitude.y,
        attitude.z,
        attitude.w,
        u,
        v,
        w,
        a,
        b,
        c,
      ),
      -1,
    );
    if (!closed) state.set([speed.x, speed.y, speed.z], 7);
    return {
      state,
      sway: turned?.turns ? [rest.x, rest.y, rest.z] : [0, 0, 0],
    };
  };
  // With neither spin nor a changing shape the same offset cancels
  // from both ends of the displacement, even for an eccentric root.
  const fixed = body.firm && !outside && !turned &&
    (!start.turning || (start.turning.x === 0 && start.turning.y === 0 && start.turning.z === 0));
  const centre: IAutoMovieVector3 = fixed ? start.place : vector(launch(zero).state, 0);
  const plain: boolean = fixed || (body.firm &&
    AutoMovieGeometryVector3.distance(centre, start.place) === 0);
  /** The way of the centre of mass that brings the root to a place some seconds after the begin. */
  const lead = (
    { at }: AutoMoviePhysicsFlight.IWishPlace,
    seconds: number,
    more: IAutoMovieVector3,
  ): IAutoMovieVector3 => {
    const place: Float64Array = new Float64Array(3);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(at, begins + seconds, "left", place);
    let offset: IAutoMovieVector3 = zero;
    if (!plain) {
      const { state, sway } = launch(zero);
      const own: Float64Array = new Float64Array(STATE);
      const second: number = begins + seconds;
      prepareArc({ state, start: begins, end: second, pull: [0, 0, 0], twist: [0, 0, 0], sway }).read(
        second,
        own,
      );
      offset = AutoMovieGeometryVector3.subtract(
        vector(own, 0),
        vector(writeRoot(body, second, own, 1), 0),
      );
    }
    return AutoMovieGeometryVector3.add(
      AutoMovieGeometryVector3.subtract(AutoMovieGeometryVector3.add(vector(place, 0), offset), centre),
      more,
    );
  };

  let arrival: number | null = timed ? timed.second! - begins : null;
  let [passes, before]: [number, number] = [0, 0];
  let best: ITry | null = null;
  // Only a deferred projection has a different terminal action. Keep
  // its input so a cycle can go directly to the same last shot.
  type Carry = typeof carry;
  interface IDeferred {
    readonly before: number;
    readonly passes: number;
    readonly carry: Carry;
  }
  const deferred: IDeferred[] = [];
  for (let round: number = 0; round < ROUNDS; ++round) {
    const { place, pass: via, height: lift, turn: spin } = carry;
    const prior = correct.visit(before, passes, place.x, place.y, place.z,
      via.x, via.y, via.z, lift, spin.x, spin.y, spin.z);
    const terminal = round + 1 === ROUNDS || prior >= 0;
    if (prior >= 0) {
      const lastInput = deferred[prior + (ROUNDS - 1 - prior) % (round - prior)];
      if (!lastInput) break;
      ({ before, passes, carry } = lastInput);
    }
    given.work?.debit("attempts");
    if (round > 0) given.work?.debit("renewals");
    const told: IFindingReport = report.open();
    const strains: IFindingReport = report.open();
    let speed: IAutoMovieVector3 = zero;
    let time: IFlightTime | null = null;
    /** Distances that are still missed, metres, and the attitude in radians. */
    let [off, turn]: [number, number] = [0, 0];
    if (!closed && aims) {
      if (!timed) {
        const way: IAutoMovieVector3 = lead(last, before, carry.place);
        const pass: IAutoMovieVector3 | null = passing &&
          lead(passing, passes, carry.pass);
        const slowest = plain && !outside && !passing && !bounces && others.every(({ type }) => type === "speed")
          ? slowestPass(last.at, begins, centre, gravity, near, slow, fast) : null;
        if (slowest?.conflict !== undefined) {
          const speeds = others.map((wish) => wish.statement);
          told.tell(
            "conflict",
            [last.statement, ...speeds, slowest.conflict, slowest.prefers],
            `a speed from ${slow} to ${fast} metres per second`,
            `The nearest launch speed for the moving place of statement ${last.statement} is ${slowest.conflict} metres per second, taking ${slowest.prefers} seconds. This speed is taken.`,
            "Widen the speed range, or move the place.",
            speeds,
          );
        }
        const found = slowest === null ? timeShot(told, {
          way,
          pass,
          lift: carry.height,
          gravity,
          vertical: { up, weight },
          wishes: wishes.filter(
            (wish) => wish === passing || others.includes(wish),
          ),
          statement: last.statement,
          tolerance: near,
        }) : { ...slowest, projected: null, passes: 0 };
        if (found.projected && passing && pass && !terminal) {
          const [end, via] = found.projected;
          if (
            AutoMovieGeometryVector3.distance(way, lead(last, end, carry.place)) > distance ||
            AutoMovieGeometryVector3.distance(pass, lead(passing, via, carry.pass)) > distance
          ) {
            deferred[round] = { before, passes, carry };
            [before, passes] = found.projected;
            continue;
          }
        }
        time = found;
        arrival = found.prefers;
        if (slowest === null) off = AutoMovieGeometryVector3.distance(way, lead(last, arrival, carry.place));
        if (passing && pass)
          off =
            Math.max(off, AutoMovieGeometryVector3.distance(pass, lead(passing, found.passes, carry.pass)));
        [before, passes] = [arrival, found.passes];
      }
      if (arrival! > 0)
        speed = AutoMovieGeometryVector3.addScaled(
          AutoMovieGeometryVector3.scale(lead(last, arrival!, carry.place), 1 / arrival!),
          gravity,
          -arrival! / 2,
        );
    } else if (!closed)
      speed = chooseSpeed(told, others, height ? fall : gravity, slow, carry.height);

    const { state, sway } = launch(speed);
    const lands: boolean = !closed && aims && arrival! > 0;
    const above: number | null = !closed && height && !told.left.has(height.statement)
      ? height.above
      : null;
    const until: number = Math.max(
      lands ? arrival! : 0,
      turned ? turned.second - begins : 0,
      above !== null && !aims ? (2 * AutoMovieGeometryVector3.length(speed)) / weight : 0,
    );
    let ways: readonly IFlightWay[] | null = null;
    if (outside && until > 0) {
      /** What is missed: the place, the place on the way, the height and the turn. */
      const missed: Float64Array = new Float64Array(10);
      const write = ({ x, y, z }: IAutoMovieVector3, at: number): void => missed.set(
        [x, y, z],
        at,
      );
      const followed: readonly IFlightWay[] = fallFreely(
        { ...given, report: strains, sway },
        state,
        begins,
        begins + until,
      );
      ways = followed;
      if (lands) {
        const own: Float64Array = readFlyingRoot(body, followed, begins + arrival!);
        const at: Float64Array = new Float64Array(3);
        AutoMovieGeometryCubicPieceOperations.readStagedCurve(last.at, begins + arrival!, "left", at);
        const miss: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
          vector(at, 0),
          vector(own, 0),
        );
        off = Math.max(off, AutoMovieGeometryVector3.length(miss));
        write(miss, 0);
        if (passing && !told.left.has(passing.statement)) {
          const { nearest: { offset } } = findPass(
            (second, out) => {
              const root: Float64Array = readFlyingRoot(body, followed, second);
              out.set(root.subarray(0, 3));
              out.set(root.subarray(7, 10), 3);
            },
            passing.at,
            begins,
            begins + arrival!,
            near,
          );
          off = Math.max(off, AutoMovieGeometryVector3.length(vector(offset, 0)));
          write(AutoMovieGeometryVector3.scale(vector(offset, 0), -1), 3);
        }
      }
      if (above !== null) {
        const miss: number = above - readTop(followed, up);
        off = Math.max(off, Math.abs(miss));
        missed[6] = miss;
      }
      if (turned) {
        const own: Float64Array = readFlyingRoot(body, followed, turned.second);
        const miss: IAutoMovieVector3 = AutoMovieGeometryRotationOperations.rotationVectorLog(
          AutoMovieGeometryQuaternion.multiply(
            target,
            AutoMovieGeometryQuaternion.inverse({ x: own[3], y: own[4], z: own[5], w: own[6] }),
          ),
        );
        turn = AutoMovieGeometryVector3.length(miss);
        write(miss, 7);
      }
      if ((off > distance || turn > angle) && !terminal) {
        const { place: p, pass: q, height: h, turn: r } = carry;
        const next: Float64Array = correct(
          [p.x, p.y, p.z, q.x, q.y, q.z, h, r.x, r.y, r.z],
          missed,
        );
        carry = { place: vector(next, 0), pass: vector(next, 3), height: next[6]!, turn: vector(next, 7) };
      }
    }
    const miss: number = Math.max(off / distance, turn / angle);
    if (!best || miss < best.miss)
      best = { miss, told, strains, state, sway, ways, speed, time, arrival };
    if (miss <= 1 || terminal) break;
  }
  const { miss, told, strains, state, sway, speed } = best!;
  let { time, ways } = best!;
  let nearest: IFlightAim["nearest"];
  ({ arrival } = best!);
  report.join(told);
  if (closed && aims && !timed) {
    // A stated speed is kept, so this flight is that of the body.
    const passed = timePass({ ...given, sway }, state, begins, last);
    ({ time, nearest } = passed);
    arrival = time.prefers;
    // An attitude may have asked for the flight up to its second, which can lie behind the arrival.
    if (outside && (!ways || ways[ways.length - 1]!.end < passed.ways[passed.ways.length - 1]!.end)) ({ ways } = passed);
  }

  // What decided the begin, and what nobody did.
  const size: number = AutoMovieGeometryVector3.length(speed);
  const same: number = arrival ? near / arrival : 0;
  const by: readonly AutoMoviePhysicsFlight.IWish[] = closed
    ? []
    : timed
      ? [timed]
      : [
          ...places.slice(-2),
          ...others.filter(
            (wish) => wish.type !== "speed" || size <= wish.least + same || size >= wish.most - same,
          ),
        ];
  const chosen: ("speed" | "time" | "turning")[] = [];
  if (
    !closed &&
    (aims
      ? time !== null && time.least < time.most
      : !height && !(slow === fast && others.some(({ type }) => type === "direction")))
  )
    chosen.push("speed");
  if (!closed && time?.several) chosen.push("time");
  if (!start.turning && !turned) chosen.push("turning");
  return {
    state,
    sway,
    ways,
    nearest,
    strains,
    miss,
    arrival,
    time,
    chosen,
    decides: {
      speed: by.map(({ statement }) => statement).filter(
        (statement) => !report.left.has(statement),
      ),
      turning: turned ? [turned.statement] : [],
    },
  };
}

/**
 * Greatest number of shots, dimensionless. Without other forces the first one is exact. Where each shot
 * misses a third of the correction before it, even the plain correction leaves `(1/3)^16 < 3e-8` of the first
 * miss. Used up before the tolerance is met, the best flight counts and every wish that it misses is told.
 */
const ROUNDS: number = 16;

/** A begin. */
interface ILaunch {
  readonly state: Float64Array;
  readonly sway: readonly [number, number, number];
}

/** A begin that was flown, and what it misses as a multiple of what counts as met. */
interface ITry extends ILaunch, Pick<IFlightAim, "ways" | "strains" | "miss" | "time" | "arrival"> {
  readonly told: IFindingReport;
  readonly speed: IAutoMovieVector3;
}

import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMoviePhysicsFlight } from "../../services/AutoMoviePhysicsFlight";
import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { findRise } from "../influence/findRise";
import { standsWithin } from "../loose-simulation/standsWithin";
import type { IFlightCase } from "./IFlightCase";
import type { IFlightTouch } from "./IFlightTouch";
import type { IFlightWay } from "./IFlightWay";
import { placeMove } from "./placeMove";
import type { IFlown } from "./IFlown";
import { PICTURE } from "./PICTURE";
import { STATE } from "./STATE";
import { bounceBall } from "./bounceBall";
import { findMeeting } from "./findMeeting";
import { holdRoot } from "./holdRoot";
import { prepareArc } from "./prepareArc";
import { prepareFlightEvents } from "./prepareFlightEvents";
import { pushBody } from "./pushBody";
import { readGap } from "./readGap";
import { readPassing } from "./readPassing";
import { rideSolid } from "./rideSolid";
import { rollBall } from "./rollBall";
import { slowFlight } from "./slowFlight";
import { stepFreely } from "./stepFreely";
import { writeFlightPieces } from "./writeFlightPieces";
import { writeRoot } from "./writeRoot";

/**
 * Follow a body from touch to touch.
 *
 * In the air it flies its parabola, on a surface a ball slides, rolls and comes to rest, and in what it passes through it is
 * slowed. At each touch it bounces, stays, sticks or enters, as the pair states. A tie that is pulled
 * too hard lets it go on without it.
 *
 * A touch whose other side answers too ends the flight, and so does every one that a single contact does not
 * decide: that of a body that is no ball, and that of a ball which stays between two solids.
 *
 * @param begin About the centre of mass at the begin.
 */
export function walkFlight(
  given: IFlightCase,
  begin: Float64Array,
  start: number,
  end: number,
): IFlown {
  const { report, need, body, mass, ball, equal, gravity, solids, distance, angle, near } = given;
  const touches: AutoMoviePhysicsFlight.ITouched[] = [];
  const exits: AutoMoviePhysicsFlight.IExit[] = [];
  const parted: AutoMoviePhysicsFlight.IParted[] = [];
  const stretches: AutoMoviePhysicsFlight.IStretch[] = [];
  const ways: IFlightWay[] = [];
  /** Solids that it is still at, with the gap at the last touch. */
  const held: Map<number, number> = new Map();
  const passed: Set<number> = new Set();
  /** Statements whose centre was within the body where that has no volume. */
  const within: Set<number> = new Set();
  /** A speed that shifts the place by less than the error over all of the time is none. */
  const still: number = distance / (end - start);
  /** The case with the influences that still act. */
  let current: IFlightCase = given;
  let events = prepareFlightEvents(given.outside);
  const patches = new Map<number, (press: number) => number>();
  let state: Float64Array = begin;
  let now: number = start;
  let support: number = -1;
  let ride: number = -1;
  let count: number = 0;

  const tell = (
    { second, solid, point: [x, y, z], normal: [nx, ny, nz] }: IFlightTouch,
    impulse: IAutoMovieVector3 | null,
  ): AutoMoviePhysicsFlight.ITouched =>
    ({
      second,
      solid,
      point: { x, y, z },
      normal: { x: nx, y: ny, z: nz },
      impulse,
    });
  const finish = (stopped: AutoMoviePhysicsFlight.ITouched | null): IFlown => ({
    // A body that is stopped where it begins still has a place there.
    move: ways.length === 0
      ? holdRoot(writeRoot(body, now, state, 1), now)
      : writeFlightPieces(body, ways, distance, angle),
    stretches,
    touches,
    exits,
    parted,
    stopped,
    end: now,
  });
  const extend = (
    kind: AutoMoviePhysicsFlight.IStretch["kind"],
    solid: number | null,
    to: number,
  ): void => {
    const before = stretches[stretches.length - 1];
    if (before?.kind === kind && before.solid === solid)
      stretches[stretches.length - 1] = {
        kind,
        solid,
        interval: { start: before.interval.start, end: to },
      };
    else stretches.push({ kind, solid, interval: { start: now, end: to } });
  };
  const readNow = (solid: number): IFlightTouch => readGap(
    given,
    holdRoot(writeRoot(body, now, state, 1), now),
    solid,
    now,
  );
  /** Whether a ball that leaves a touch so slowly comes back before it is away by more than the error. */
  const settles = (
    { solid, second, normal: [nx, ny, nz] }: IFlightTouch,
    own: Float64Array,
    either: boolean,
  ): boolean => {
    // The normal of a ball runs through its centre, so its turning adds nothing along it.
    const [x, y, z] = readPassing(solids[solid], second, own);
    const leave: number = x * nx + y * ny + z * nz;
    const { outside } = current;
    const force: Float64Array = new Float64Array(6);
    if (outside) outside.read(second, writeRoot(body, second, own, 1), force);
    const share: number = outside ? 1 / mass : 0;
    const pull: number = -((gravity.x +
      share * force[0]) * nx +
      (gravity.y +
      share * force[1]) * ny +
      (gravity.z +
      share * force[2]) * nz);
    return pull > 0 &&
      (leave *
        (either ? Math.abs(leave) : Math.max(0, leave))) / (2 *
        pull) < distance;
  };

  const meets: readonly number[] = given.links && end > start
    ? given.meets
    : [];
  // Precompute world bounding spheres once for solids that remain stationary across `[start, end]`.
  const staticSpheres: Float64Array | null = given.links && meets.length > 0
    ? new Float64Array(4 * solids.length)
    : null;
  if (staticSpheres !== null && given.links) {
    staticSpheres.fill(-1);
    const solidPose: Float64Array = new Float64Array(7);
    for (const solid of meets) {
      if (!standsWithin(solids[solid]!, start, end)) continue;
      const base: number = 4 * (solid + 1);
      const sr: number = given.links.balls[base + 3]!;
      if (sr < Infinity) {
        placeMove(solids[solid]!, start, solidPose, 0);
        const lx: number = given.links.balls[base]!;
        const ly: number = given.links.balls[base + 1]!;
        const lz: number = given.links.balls[base + 2]!;
        const qx: number = solidPose[3]!;
        const qy: number = solidPose[4]!;
        const qz: number = solidPose[5]!;
        const qw: number = solidPose[6]!;
        const tx: number = 2 * (qy * lz - qz * ly);
        const ty: number = 2 * (qz * lx - qx * lz);
        const tz: number = 2 * (qx * ly - qy * lx);
        const outBase: number = 4 * solid;
        staticSpheres[outBase] = solidPose[0]! + lx + qw * tx + (qy * tz - qz * ty);
        staticSpheres[outBase + 1] = solidPose[1]! + ly + qw * ty + (qz * tx - qx * tz);
        staticSpheres[outBase + 2] = solidPose[2]! + lz + qw * tz + (qx * ty - qy * tx);
        staticSpheres[outBase + 3] = sr;
      }
    }
  }
  for (const solid of meets) {
    const read: IFlightTouch = readNow(solid);
    if (read.gap > near) continue;
    const { response, keeps } = solids[solid];
    if (response === null && keeps && read.gap < -near) {
      // It begins inside, so it is slowed from the begin on.
      need("mass");
      passed.add(solid);
      continue;
    }
    // A ball that lies still on a surface, or moves along it, is borne by it.
    if (
      ball !== null && support < 0 && keeps && response !== null && response !== "sticks" && Math.abs(read.gap) <= distance
      && settles(read, state, true)
    )
      support = solid;
    else held.set(solid, read.gap);
  }

  while (now < end) {
    if (count >= TOUCHES) {
      report.tell(
        "undecided",
        [touches.length, now],
        `at most ${TOUCHES} touches`,
        `After ${touches.length} touches the body still changes what it does at second ${now}. It stays there from then on.`,
        "Shorten the time, or lower the restitution.",
      );
      state = state.slice();
      state.fill(0, 7);
      ways.push(
        prepareArc({
          state,
          start: now,
          end,
          pull: [0, 0, 0],
          twist: [0, 0, 0],
        }),
      );
      extend("rests", ride >= 0 ? ride : support >= 0 ? support : null, end);
      now = end;
      break;
    }
    const { outside } = current;
    const room: number = events?.until(now, end) ?? end;
    let way: IFlightWay;
    let kind: AutoMoviePhysicsFlight.IStretch["kind"] = "flies";
    if (ride >= 0) {
      way = rideSolid(solids[ride], state, now, end);
      kind = "rests";
    } else if (support >= 0) {
      need("mass");
      need("inertia");
      const roll = rollBall(current, support, state, now, room, still, patches);
      if (!roll) {
        // It leaves the surface.
        held.set(support, 0);
        [support, count] = [-1, count + 1];
        continue;
      }
      if (!equal && roll.kind !== "rests")
        return finish(tell(readNow(support), null));
      ({ way, kind } = roll);
    } else if (passed.size > 0) {
      const slowed: IFlightWay | number = slowFlight(
        current,
        passed,
        state,
        now,
        room,
        still,
      );
      if (typeof slowed === "number") {
        ride = slowed;
        continue;
      }
      way = slowed;
    } else way = stepFreely(current, state, now, room);

    // The step ends where a tie gives way, where the body leaves what it passes, or at a touch.
    const path: IFlightWay = way;
    let last: number = way.end;
    let left: number = -1;
    let gives: number | null = null;
    let touch: IFlightTouch | null = null;
    /** The first second until another one at which a limit is passed. */
    const findPassed = (
      { over }: AutoMoviePhysicsInfluencePreparing.ILimit,
      until: number,
    ): number | null => {
      const own: Float64Array = new Float64Array(STATE);
      const value = (second: number): number => {
        path.read(second, own);
        return over(second, writeRoot(body, second, own, 1));
      };
      if (value(now) > 0) return now;
      const steps: number = Math.max(1, Math.ceil((until - now) / PICTURE));
      return findRise(
        value,
        Array.from({ length: steps + 1 }, (_, step) =>
          step === steps ? until : now + ((until - now) * step) / steps,
        ),
      );
    };
    const limits: readonly AutoMoviePhysicsInfluencePreparing.ILimit[] = outside?.limits ??
      [];
    for (const limit of limits) {
      const second: number | null = limit.type === "parts"
        ? findPassed(limit, last)
        : null;
      if (second !== null && (second < last || gives === null))
        [last, gives] = [second, limit.statement];
    }
    if (last > now) {
      for (const solid of passed) {
        // Just behind the touch it is inside, unless it only grazes.
        const [x, y, z] = readPassing(solids[solid], now, state);
        const pace: number = Math.sqrt(x * x + y * y + z * z);
        const out: IFlightTouch | null = findMeeting(
          current,
          way,
          solid,
          Math.min(last, now + (pace > 0 ? (2 * distance) / pace : 0)),
          last,
          null,
          true,
        );
        if (out && out.second < last)
          [last, left, gives] = [out.second, solid, null];
      }
      if (ride < 0) {
        let wayBox: Float64Array | null = null;
        if (way.bound && given.links) {
          const shape: Float64Array = new Float64Array(15);
          body.read(now, shape);
          const [bx, by, bz, br] = given.links.balls;
          const dxR: number = bx! - shape[0]!;
          const dyR: number = by! - shape[1]!;
          const dzR: number = bz! - shape[2]!;
          const reach: number = br! + Math.sqrt(dxR * dxR + dyR * dyR + dzR * dzR) + near;
          if (reach < Infinity) {
            wayBox = new Float64Array(6);
            way.bound(now, last, reach, wayBox);
          }
        }
        for (const solid of meets) {
          if (passed.has(solid) || solid === support) continue;
          if (wayBox !== null && staticSpheres !== null) {
            const outBase: number = 4 * solid;
            const sr: number = staticSpheres[outBase + 3]!;
            if (sr >= 0) {
              const cx: number = staticSpheres[outBase]!;
              const cy: number = staticSpheres[outBase + 1]!;
              const cz: number = staticSpheres[outBase + 2]!;
              if (
                wayBox[3]! < cx - sr || wayBox[0]! > cx + sr ||
                wayBox[4]! < cy - sr || wayBox[1]! > cy + sr ||
                wayBox[5]! < cz - sr || wayBox[2]! > cz + sr
              )
                continue;
            }
          }
          const met: IFlightTouch | null = findMeeting(
            current,
            way,
            solid,
            now,
            last,
            held.get(solid) ?? null,
            false,
          );
          if (met && (met.second < last || !touch)) {
            [last, touch, left, gives] = [met.second, met, -1, null];
            if (wayBox !== null && way.bound && given.links) {
              const shape: Float64Array = new Float64Array(15);
              body.read(now, shape);
              const [bx, by, bz, br] = given.links.balls;
              const dxR: number = bx! - shape[0]!;
              const dyR: number = by! - shape[1]!;
              const dzR: number = bz! - shape[2]!;
              way.bound(now, last, br! + Math.sqrt(dxR * dxR + dyR * dyR + dzR * dzR) + near, wayBox);
            }
          }
        }
      }
      for (const limit of limits) {
        const { statement } = limit;
        const second: number | null = limit.type === "inside" && !within.has(statement)
          ? findPassed(limit, last)
          : null;
        if (second === null) continue;
        within.add(statement);
        report.tell(
          "missing",
          [statement, second],
          "solids that bound a volume",
          `The centre of the field of statement ${statement} is within the body at second ${second}, and its solids there bound no volume, so nothing tells how its mass is spread. It is assumed to lie at the centre of mass.`,
          "Close a mesh of the body, or give it a solid with a volume.",
        );
      }
    }
    if (last > now) {
      ways.push({ ...way, end: last });
      extend(kind, ride >= 0 ? ride : support >= 0 ? support : null, last);
      const own: Float64Array = new Float64Array(STATE);
      way.read(last, own);
      now = last;
      state = ride < 0 && now < end && events ? pushBody(current, own, now, events.pushes(now)) : own;
    }
    if (now < end)
      for (const solid of [...held.keys()])
        if (solid !== touch?.solid && readNow(solid).gap > near)
          held.delete(solid);

    if (gives !== null) {
      parted.push({ second: now, statement: gives });
      current = { ...current, outside: current.outside!.release(gives) };
      events = prepareFlightEvents(current.outside);
      continue;
    }
    if (left >= 0) {
      passed.delete(left);
      exits.push({ second: now, solid: left });
      held.set(left, 0);
      continue;
    }
    if (!touch) continue;

    ++count;
    const { solid } = touch;
    const { response, keeps } = solids[solid];
    if (!keeps) return finish(tell(touch, null));
    need("mass");
    if (response === null) {
      touches.push(tell(touch, { x: 0, y: 0, z: 0 }));
      passed.add(solid);
      held.delete(solid);
      continue;
    }
    current = { ...current, sway: undefined };
    if (response === "sticks") {
      const own: Float64Array = new Float64Array(STATE);
      rideSolid(solids[solid], state, now, end).read(now, own);
      touches.push(
        tell(touch, {
          x: mass * (own[7] - state[7]),
          y: mass * (own[8] - state[8]),
          z: mass * (own[9] - state[9]),
        }),
      );
      [state, ride] = [own, solid];
      continue;
    }
    if (ball === null) return finish(tell(touch, null));
    if (response.friction > 0) need("inertia");
    const bounced = bounceBall(current, state, touch);
    if (!settles(touch, bounced.state, false)) held.set(solid, 0);
    else if (support >= 0) return finish(tell(touch, null));
    else {
      support = solid;
      held.delete(solid);
    }
    const [x, y, z] = bounced.impulse;
    touches.push(tell(touch, { x, y, z }));
    ({ state } = bounced);
  }
  return finish(null);
}

/**
 * Dimensionless contact-event cap (`1000`, accommodating a `99%` restitution
 * ball's ~380 bounces from 1 m before settling). When exhausted, `walkFlight`
 * terminates the flight at the last contact and records an `"undecided"` finding.
 * Invariant under length, mass, and time unit rescaling.
 */
const TOUCHES: number = 1_000;

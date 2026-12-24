import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMoviePhysicsFlight } from "../../services/AutoMoviePhysicsFlight";
import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { findRise } from "../influence/findRise";
import type { IFlightBody } from "./IFlightBody";
import type { IFlightCase } from "./IFlightCase";
import type { IFlightPieces } from "./IFlightPieces";
import type { IFlightTouch } from "./IFlightTouch";
import type { IFlightWay } from "./IFlightWay";
import type { IFlown } from "./IFlown";
import { STATE } from "./STATE";
import { bounceFlight } from "./bounceFlight";
import { boundMove } from "./boundMove";
import { findFaceExit } from "./findFaceExit";
import { findFlightTouch } from "./findFlightTouch";
import { findParting } from "./findParting";
import { followSurface } from "./followSurface";
import { holdRoot } from "./holdRoot";
import { joinFlightPieces } from "./joinFlightPieces";
import { listFaceEdges } from "./listFaceEdges";
import { placeMove } from "./placeMove";
import { prepareEvenWay } from "./prepareEvenWay";
import { prepareForcedWay } from "./prepareForcedWay";
import { prepareFreeWay } from "./prepareFreeWay";
import { readGap } from "./readGap";
import { readPassing } from "./readPassing";
import { rideSolid } from "./rideSolid";
import { slowInfluence } from "./slowInfluence";
import { writeFlightPieces } from "./writeFlightPieces";
import { writeRoot } from "./writeRoot";

/**
 * Greatest number of parts. A ball that keeps 99 % of its speed meets a floor 380 times
 * from a metre on before it stays.
 */
const PARTS: number = 1_000;

/** Width of time, as a share of what is left, below which no breach is searched. */
const FINEST: number = 1 / 1_099_511_627_776;

/**
 * Follow a body from touch to touch.
 *
 * Between two touches one law holds, and its movement is written as curves. The first
 * touch along these curves is proven. There it bounces, stays, sticks or enters, as the
 * pair states, and the next part begins. A tie that is pulled too hard ends a part too, and
 * the body goes on without it. A touch whose other side answers too ends it, and
 * so does every one that a single contact does not decide: that of a body that is no ball,
 * a ball that stays on an edge, on something round, between two faces or on what moves.
 *
 * A turning that cannot be followed goes on evenly, and a body whose movement cannot be
 * followed at all stays where it is. Both are told.
 *
 * @param state About the centre of mass at the begin.
 */
export function walkFlight(
  given: IFlightCase,
  begin: Float64Array,
  start: number,
  end: number,
): IFlown {
  const { report, need, body, mass, ball, equal, gravity, solids, distance, angle, near: far } = given;
  const touches: AutoMoviePhysicsFlight.ITouched[] = [];
  const exits: AutoMoviePhysicsFlight.IExit[] = [];
  const parted: AutoMoviePhysicsFlight.IParted[] = [];
  const stretches: AutoMoviePhysicsFlight.IStretch[] = [];
  const parts: { readonly move: AutoMoviePhysicsInfluencePreparing.IMove; readonly end: number }[] = [];
  /** Solids that are not tested until the body was so far from them. */
  const near: Map<number, { readonly gap: number; readonly held: boolean }> = new Map();
  const passed: Set<number> = new Set();
  /** Statements whose centre was within the body where that has no volume. */
  const within: Set<number> = new Set();
  /** A speed that shifts the place by less than the error over all of the time is none. */
  const still: number = distance / (end - start);
  /** The case with the influences that still act. */
  let current: IFlightCase = given;
  let [worst, twist]: [number, number] = [0, 0];
  let state: Float64Array = begin;
  let now: number = start;
  let support: ISupport | null = null;
  let ride: number = -1;
  let ahead: number = Infinity;
  /** Whether its movement is taken as even, because it could not be followed. */
  let plain: boolean = false;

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
  const finish = (stopped: AutoMoviePhysicsFlight.ITouched | null): IFlown => {
    // A body that is stopped where it begins still has a place there.
    if (parts.length === 0)
      parts.push({ move: holdRoot(writeRoot(body, now, state, 1), now), end: now + 1 });
    return {
      move: joinFlightPieces(parts),
      stretches,
      touches,
      exits,
      parted,
      stopped,
      end: now,
      distance: worst,
      angle: twist,
    };
  };
  const extend = (
    kind: AutoMoviePhysicsFlight.IStretch["kind"],
    solid: number | null,
    to: number,
  ): void => {
    const before = stretches[stretches.length - 1];
    if (before?.kind === kind && before.solid === solid)
      stretches[stretches.length -
      1] = { kind, solid, interval: { start: before.interval.start, end: to } };
    else stretches.push({ kind, solid, interval: { start: now, end: to } });
  };
  /** End with a body that stays where it is. */
  const stay = (solid: number | null): IFlown => {
    parts.push({
      move: holdRoot(writeRoot(body, now, state, 1), now, end),
      end,
    });
    extend("rests", solid, end);
    now = end;
    return finish(null);
  };
  /** Speed at which the point of the ball at a solid leaves it, and how hard it is pulled back. */
  const readRebound = (
    { solid, second, normal: [nx, ny, nz] }: IFlightTouch,
    own: Float64Array,
  ): readonly [number, number] => {
    // The normal of a ball runs through its centre, so its turning adds nothing along it.
    const [x, y, z] = readPassing(solids[solid], second, own);
    const leave: number = x * nx + y * ny + z * nz;
    const { outside } = current;
    const force: Float64Array = new Float64Array(6);
    if (outside) outside.read(second, writeRoot(body, second, own, 1), force);
    const share: number = outside ? 1 / mass : 0;
    return [
      leave,
      -((gravity.x + share * force[0]) * nx + (gravity.y + share * force[1]) * ny + (gravity.z + share * force[2]) * nz),
    ];
  };
  /** Whether a ball that leaves so slowly comes back before it is away by more than the error. */
  const settles = ([leave, pull]: readonly [number, number]): boolean => pull > 0 &&
    (leave *
    Math.abs(leave)) / (2 *
    pull) < distance;
  /** What bears a ball from a touch on: an even face of something that no longer moves. */
  const findSupport = (touch: IFlightTouch): ISupport | null => {
    const [way, turn] = boundMove(solids[touch.solid], touch.second, end);
    if (way > 0 || turn > 0) return null;
    const edges: Float64Array | null = listFaceEdges(given, touch);
    return edges && { touch, edges };
  };

  const meets: readonly number[] = given.links && end > start
    ? given.meets
    : [];
  for (const solid of meets) {
    const read: IFlightTouch = readGap(
      given,
      holdRoot(writeRoot(body, start, state, 1), start),
      solid,
      start,
    );
    if (read.gap > far) continue;
    if (
      solids[solid].response === null &&
      solids[solid].keeps &&
      read.gap < -far
    ) {
      // It begins inside, so it is slowed from the begin on.
      need("mass");
      passed.add(solid);
      continue;
    }
    near.set(solid, { gap: far, held: true });
    // A ball that lies still on a face, or moves along it, is borne by it.
    const { response, keeps } = solids[solid];
    if (
      ball === null ||
      support ||
      !keeps ||
      response === null ||
      response === "sticks" ||
      Math.abs(read.gap) > distance
    )
      continue;
    const rebound: readonly [number, number] = readRebound(read, state);
    if (settles([Math.abs(rebound[0]), rebound[1]]))
      support = findSupport(read);
    if (support) near.delete(solid);
  }
  if (passed.size > 0)
    ride = findRest(current, state, now, passed, end, 2 * still);

  for (let count: number = 0; now < end; ++count) {
    const bears: number | null = ride >= 0
      ? ride
      : support
        ? support.touch.solid
        : null;
    if (count >= PARTS) {
      report.tell(
        "undecided",
        [touches.length, now],
        `at most ${PARTS} parts`,
        `After ${PARTS} parts with ${touches.length} touches the body still changes what it does at second ${now}. It stays there from then on.`,
        "Shorten the time, or lower the restitution.",
      );
      return stay(bears);
    }
    let way: IFlightWay | null;
    let kind: AutoMoviePhysicsFlight.IStretch["kind"] = "flies";
    let lifts: boolean = false;
    const planned: number = Math.min(end, now + ahead);
    const slowed: AutoMoviePhysicsInfluencePreparing.IReader | null = passed.size > 0
      ? slowInfluence(current, [...passed])
      : current.outside;
    if (ride >= 0) {
      way = rideSolid(solids[ride], state, now, end);
      kind = "rests";
    } else if (support) {
      need("mass");
      need("inertia");
      const followed = followSurface(
        current,
        { ...support.touch, second: now },
        state,
        end,
      );
      if (followed && !equal && followed.kind !== "rests")
        return finish(tell({ ...support.touch, second: now }, null));
      way = followed && followed.way;
      if (followed) ({ kind, lifts } = followed);
    } else if (plain) way = prepareEvenWay(gravity, state, now, end);
    else if (slowed) {
      need("inertia");
      way = prepareForcedWay(body, mass, gravity, slowed, state, now, planned, distance, angle, passed.size === 0 ? undefined : (
        second,
        own,
        force,
      ) => {
        // It may come to a stop inside, where the resistance jumps.
        let least: number = Infinity;
        for (const solid of passed) {
          const speed: readonly number[] = readPassing(solids[solid], second, own);
          const size: number = Math.sqrt(speed.reduce((sum, one) => sum + one * one, 0));
          if (size <= still) {
            if (second > now) return 0;
            continue;
          }
          const loss: number = -speed.reduce((sum, one, axis) => sum + one * (force[axis] / mass + [gravity.x, gravity.y, gravity.z][axis]), 0) / size;
          if (loss > 0) least = Math.min(least, size / loss);
        }
        return least;
      });
    } else {
      if (state[10] !== 0 || state[11] !== 0 || state[12] !== 0)
        need("inertia");
      way = prepareFreeWay(body, gravity, state, now, end, angle);
    }
    if (way && way.end <= now && lifts && support) {
      near.set(support.touch.solid, { gap: distance / 2, held: false });
      support = null;
      continue;
    }
    const written: IFlightPieces | null = way && way.end > now
      ? writeFlightPieces(body, way, distance, angle)
      : null;
    if (!way || !written) {
      const goes: boolean = bears === null && !plain;
      report.tell(
        "undecided",
        [now],
        "a movement that can be followed and stored",
        `The movement of the body from second ${now} on cannot be followed within the error that counts as met. ${goes ? "It turns on evenly under its weight alone" : "It stays there"}.`,
        "Shorten the time, or widen the tolerance.",
      );
      if (!goes) return stay(bears);
      plain = true;
      continue;
    }
    const path: IFlightWay = way;

    // The part ends where its law does, at an edge, where it leaves what it passes, where a tie gives way, or at a touch.
    let last: number = way.end;
    let left: number = -1;
    let edge: boolean = false;
    let gives: number | null = null;
    if (support) {
      const own: IFlightPieces | null = writeFlightPieces(
        CENTRE,
        way,
        distance,
        angle,
      );
      const exit: number | null = own &&
        findFaceExit(own.place, support.edges, support.touch.normal, last);
      if (exit !== null) [last, edge] = [exit, true];
    }
    for (const solid of passed) {
      // Just behind the touch it is inside, unless it only grazes.
      const pace: number = Math.sqrt(
        readPassing(solids[solid], now, state).reduce(
          (sum, one) => sum + one * one,
          0,
        ),
      );
      const from: number = Math.min(
        last,
        now + (pace > 0 ? distance / pace : 0),
      );
      const out: number | null = findParting(
        given,
        written,
        solid,
        from,
        last,
        0,
      );
      if (out !== null && out < last) [last, left, edge] = [out, solid, false];
    }
    const limits: readonly AutoMoviePhysicsInfluencePreparing.ILimit[] = current.outside?.limits ??
      [];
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
      // Every piece shows five places in time, close enough to have a cubic between them.
      const { times } = written.place;
      const marks: readonly number[] = [...times.slice(1)].flatMap(
        (to, piece) =>
          [0, 1, 2, 3].map(
            (quarter) => times[piece] + ((to - times[piece]) * quarter) / 4,
          ),
      );
      return findRise(value, [
        ...marks.filter((second) => second < until),
        until,
      ]);
    };
    for (const limit of limits) {
      const second: number | null = limit.type === "parts"
        ? findPassed(limit, last)
        : null;
      if (second !== null && second < last)
        [last, gives, left, edge] = [second, limit.statement, -1, false];
    }
    const release = (statement: number): void => {
      parted.push({ second: now, statement });
      current = { ...current, outside: current.outside!.release(statement) };
    };
    if (gives !== null && last <= now) {
      release(gives);
      continue;
    }

    const among: [number, number][] = [];
    const freed: [number, number][] = [];
    if (ride < 0)
      for (const solid of meets) {
        if (passed.has(solid) || support?.touch.solid === solid) continue;
        const kept = near.get(solid);
        if (!kept) {
          among.push([solid, now]);
          continue;
        }
        const from: number | null = findParting(
          given,
          written,
          solid,
          now,
          last,
          kept.gap,
        );
        if (from !== null) {
          freed.push([solid, from]);
          if (from < last) among.push([solid, from]);
        } else if (
          !kept.held &&
          solids[solid].response !== null &&
          readGap(given, written, solid, last).gap < -far
        )
          // The solid comes after it faster than it leaves, so both move on together from here.
          return finish(tell(readGap(given, written, solid, now), null));
      }
    const touch: IFlightTouch | null = among.length === 0
      ? null
      : findFlightTouch(given, written, among, last, FINEST * (end - start));
    const to: number = touch ? touch.second : last;
    for (const limit of limits) {
      const { statement } = limit;
      const second: number | null = limit.type === "inside" && !within.has(statement)
        ? findPassed(limit, to)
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
    const own: Float64Array = new Float64Array(STATE);
    way.read(to, own);
    if (to > now) {
      parts.push({ move: written, end: to });
      [
        worst,
        twist,
      ] = [Math.max(worst, written.distance), Math.max(twist, written.angle)];
      extend(kind, bears, to);
      // The next flight is probably as long. A longer one is followed in more parts.
      ahead = touch ? 2 * (to - now) : 2 * ahead;
    }
    [state, now] = [own, to];
    for (const [solid, second] of freed) if (second <= to) near.delete(solid);
    if (support)
      support =
        { ...support, touch: { ...support.touch, second: now, point: followPoint(support.touch, ball!, state) } };

    if (!touch) {
      if (gives !== null) release(gives);
      else if (left >= 0) {
        passed.delete(left);
        exits.push({ second: now, solid: left });
        near.set(left, { gap: distance / 2, held: false });
      } else if (edge && support) {
        const { normal: [nx, ny, nz] } = support.touch;
        const pull: number = readRebound(support.touch, state)[1];
        // Slower than this it turns about the edge, which is no longer a face.
        if (
          state[7] ** 2 + state[8] ** 2 + state[9] ** 2 - (state[7] * nx +
          state[8] * ny +
          state[9] * nz) ** 2 <
          pull * ball!
        )
          return finish(tell(support.touch, null));
        near.set(support.touch.solid, { gap: distance / 2, held: false });
        support = null;
      } else if (lifts && support && now < end) {
        near.set(support.touch.solid, { gap: distance / 2, held: false });
        support = null;
      } else if (passed.size > 0 && way.end < planned)
        ride = findRest(current, state, now, passed, end, 2 * still);
      continue;
    }

    const { response, keeps } = solids[touch.solid];
    if (!keeps) return finish(tell(touch, null));
    need("mass");
    if (response === null) {
      touches.push(tell(touch, { x: 0, y: 0, z: 0 }));
      passed.add(touch.solid);
      continue;
    }
    if (response !== "sticks" && ball === null)
      return finish(tell(touch, null));
    const sticks: boolean = response === "sticks";
    if (response !== "sticks" && response.friction > 0) need("inertia");
    const { state: after, impulses } = bounceFlight(
      given,
      state,
      [touch, ...(support && !sticks ? [support.touch] : [])],
      sticks,
    );
    if (sticks) {
      touches.push(tell(touch, impulses[0]));
      [state, ride] = [after, touch.solid];
      continue;
    }
    if (settles(readRebound(touch, after))) {
      const borne: ISupport | null = support ? null : findSupport(touch);
      if (!borne) return finish(tell(touch, null));
      support = borne;
    } else {
      const { solid } = touch;
      near.set(solid, { gap: distance / 2, held: false });
      if (support && !settles(readRebound(support.touch, after))) {
        near.set(support.touch.solid, { gap: distance / 2, held: false });
        support = null;
      }
    }
    touches.push(tell(touch, impulses[0]));
    state = after;
  }
  return finish(null);
}

/** What bears a body. */
interface ISupport {
  readonly touch: IFlightTouch;
  readonly edges: Float64Array;
}

/** A body whose root is its centre of mass. */
const CENTRE: IFlightBody = {
  firm: true,
  stands: () => true,
  read: (_second, out) => void out.fill(0),
};

/** Where a ball touches the face on which it moves. */
function followPoint(
  { normal: [x, y, z] }: IFlightTouch,
  radius: number,
  state: Float64Array,
): [number, number, number] {
  return [state[0] - radius * x, state[1] - radius * y, state[2] - radius * z];
}

/**
 * Tell which of the solids that a body passes holds it where it came to a stop.
 *
 * @param still Speed against it below which it stands.
 * @returns Its number, or -1 when what pulls the body is stronger than its resistance.
 */
function findRest(
  { body, mass, gravity, outside, solids }: IFlightCase,
  state: Float64Array,
  second: number,
  passed: ReadonlySet<number>,
  end: number,
  still: number,
): number {
  const force: Float64Array = new Float64Array(6);
  if (outside) outside.read(second, writeRoot(body, second, state, 1), force);
  const pull: number = Math.sqrt(
    [gravity.x, gravity.y, gravity.z].reduce(
      (sum, one, axis) => sum + (mass * one + force[axis]) ** 2,
      0,
    ),
  );
  for (const solid of passed) {
    // It holds for good when it also bears the hardest pull of its own movement.
    const [, , , jerk, spin, twist] = boundMove(solids[solid], second, end);
    const frame: Float64Array = new Float64Array(7);
    placeMove(solids[solid], second, frame, 0);
    const lever: number = Math.sqrt(
      (state[0] - frame[0]) ** 2 + (state[1] - frame[1]) ** 2 + (state[2] - frame[2]) ** 2,
    );
    const speed: number = Math.sqrt(
      readPassing(solids[solid], second, state).reduce(
        (sum, one) => sum + one * one,
        0,
      ),
    );
    const move: number = jerk +
      (lever === 0 ? 0 : lever * (twist + spin * spin));
    if (speed <= still && pull + mass * move <= solids[solid].resists!)
      return solid;
  }
  return -1;
}

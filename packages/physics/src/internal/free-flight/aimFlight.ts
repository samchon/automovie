import {
  AutoMovieGeometryCubicPieceOperations as Cubic,
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryQuaternion as Quaternion,
  AutoMovieGeometryVector3 as Vector,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMoviePhysicsFlight } from "../../services/AutoMoviePhysicsFlight";
import type { IFindingReport } from "../findings/IFindingReport";
import type { IFlightAim } from "./IFlightAim";
import type { IFlightCase } from "./IFlightCase";
import type { IFlightPass } from "./IFlightPass";
import type { IFlightPieces } from "./IFlightPieces";
import type { IFlightTime } from "./IFlightTime";
import type { IFlightWay } from "./IFlightWay";
import { STATE } from "./STATE";
import { aimForced } from "./aimForced";
import { findFlightTime } from "./findFlightTime";
import { listPasses } from "./listPasses";
import { listPassingTimes } from "./listPassingTimes";
import { prepareFreeWay } from "./prepareFreeWay";
import { readTop } from "./readTop";
import { solveTurn } from "./solveTurn";
import { writeFlightPieces } from "./writeFlightPieces";
import { writeRoot } from "./writeRoot";

/** Greatest number of times that the turn at the end is brought in line with the time. */
const ROUNDS: number = 12;

/** Share of what counts as met within which two rounds are one. */
const SAME: number = 1 / 1024;

/** Share of a time by which it is changed to see to which side a flight moves. */
const TRIAL: number = 1 / 64;

/**
 * Find how a body has to leave so that its wishes come true.
 *
 * Its attitude is first, because it decides where the centre of mass lies when the root
 * gets to its place. The speed follows from the way and the time. Forces that depend on
 * its state then correct both by flights.
 *
 * A closed speed beside such forces has no arrival here. Only its flight tells it, as `findForcedTime` does.
 *
 * What is left open takes the slowest begin. Of several places with a second the first in
 * the list is aimed at. Whether the others are met is judged on the finished flight.
 *
 * Of wishes that contradict each other the first in the text counts, and the others are told. Where a
 * search does not end, the begin that comes nearest is given with how far it misses.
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
  const { report, need, number, body, gravity, outside, distance, angle, near } = given;
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const vector = (from: ArrayLike<number>, at: number): IAutoMovieVector3 => ({
    x: from[at],
    y: from[at + 1],
    z: from[at + 2],
  });
  const attitude: IAutoMovieQuaternion = Quaternion.normalize(start.attitude);
  const weight: number = Vector.length(gravity);
  const up: IAutoMovieVector3 = weight === 0
    ? zero
    : Vector.scale(gravity, -1 / weight);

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

  const turned = wishes.find((wish) => wish.type === "attitude");
  const radians: number = Math3.radians(1);
  let turning: IAutoMovieVector3 = start.turning
    ? Vector.scale(start.turning, radians)
    : zero;
  let target: IAutoMovieQuaternion | null = null;
  let sensitivity: number | null = null;
  if (outside || (turned && !start.turning)) need("inertia");
  if (turned && !start.turning) {
    const own: Float64Array = new Float64Array(4);
    Cubic.readStagedCurve(turned.at, turned.second, "left", own);
    target =
      Quaternion.normalize({ x: own[0], y: own[1], z: own[2], w: own[3] });
    const found = solveTurn(
      report,
      body,
      attitude,
      begins,
      turned,
      target,
      angle,
    );
    turning = vector(found.turning, 0);
    ({ sensitivity } = found);
  }

  /** A state about the centre of mass. An open speed is that of this centre, a closed one that of the root. */
  const launch = (values: ArrayLike<number>): Float64Array => {
    const root: Float64Array = new Float64Array(STATE);
    const { x, y, z } = start.place;
    root.set([x, y, z, attitude.x, attitude.y, attitude.z, attitude.w]);
    if (start.velocity)
      root.set([start.velocity.x, start.velocity.y, start.velocity.z], 7);
    root.set([values[3], values[4], values[5]], 10);
    const state: Float64Array = writeRoot(body, begins, root, -1);
    if (!start.velocity) state.set([values[0], values[1], values[2]], 7);
    return state;
  };
  const join = (speed: IAutoMovieVector3): Float64Array => Float64Array.of(
    speed.x,
    speed.y,
    speed.z,
    turning.x,
    turning.y,
    turning.z,
  );
  const first: Float64Array = launch(join(zero));
  const centre: IAutoMovieVector3 = vector(first, 0);
  const closed: IAutoMovieVector3 | null = start.velocity
    ? vector(first, 7)
    : null;
  /** Where the centre of mass lies from the root some seconds after the begin. */
  const readOffset = (
    seconds: number,
    told: IFindingReport,
  ): IAutoMovieVector3 => {
    const begin: IAutoMovieVector3 = Vector.subtract(centre, start.place);
    if (body.firm && Vector.length(begin) === 0) return zero;
    if (seconds === 0 || seconds === Infinity) return begin;
    if (!body.firm || Vector.length(turning) > 0) need("inertia");
    const way: IFlightWay | null = prepareFreeWay(
      body,
      zero,
      first,
      begins,
      begins + seconds,
      angle,
    );
    if (!way) {
      told.tell(
        "undecided",
        [number, seconds],
        "a turning that can be followed",
        `The turning of body ${number} cannot be followed over ${seconds} seconds. Its centre of mass is taken to lie from the root as it does at the begin.`,
        "Shorten the time, or state an inertia that is nearer to even.",
      );
      return begin;
    }
    const state: Float64Array = new Float64Array(STATE);
    way.read(begins + seconds, state);
    return Vector.subtract(
      vector(state, 0),
      vector(writeRoot(body, begins + seconds, state, 1), 0),
    );
  };

  const places = wishes.filter((wish) => wish.type === "place");
  const timed = places.find(({ second }) => second !== null);
  const aims: boolean = places.length > 0;
  const last: AutoMoviePhysicsFlight.IWishPlace = timed ??
    places[places.length -
    1];
  // On the way over a touch the speed is another one than that of the straight flight, so what is stated of it is judged at the end.
  const bounces: boolean = aims &&
    !closed &&
    wishes.some(({ type }) => type === "touch");
  const others: readonly AutoMoviePhysicsFlight.IWish[] = bounces
    ? []
    : wishes.filter(
        ({ type }) => type === "speed" || type === "height" || type === "direction",
      );

  /** The time to a place without a second, with the turn that the body has by then. */
  function findTime(
    pick: "least" | "most" | "prefers",
    wished: readonly AutoMoviePhysicsFlight.IWish[],
    into: IFindingReport,
  ): IFlightTime {
    let offset: IAutoMovieVector3 = readOffset(0, into);
    for (let round: number = 1;; ++round) {
      const told: IFindingReport = into.open();
      const found: IFlightTime = findFlightTime(told, {
        from: centre,
        velocity: closed,
        gravity,
        begins,
        target: { statement: last.statement, at: last.at },
        offset,
        wishes: wished,
        tolerance: near,
      });
      const next: IAutoMovieVector3 = readOffset(found[pick], told);
      const agrees: boolean = Vector.distance(next, offset) <= SAME * distance;
      if (agrees || round === ROUNDS) {
        into.join(told);
        if (!agrees)
          into.tell("undecided", [last.statement, ROUNDS], "one turn at the time of the arrival", `The time of the flight to the place of statement ${last.statement} and the turn of the body at that time do not agree after ${ROUNDS} rounds. The time of the last round is taken.`, "State the second at which it arrives.");
        return found;
      }
      offset = next;
    }
  }
  /** The speed of the centre of mass that leads to the last place in a time. */
  function aimPlace(seconds: number, told: IFindingReport): IAutoMovieVector3 {
    if (!(seconds > 0)) return zero;
    const at: Float64Array = new Float64Array(3);
    Cubic.readStagedCurve(last.at, begins + seconds, "left", at);
    const way: IAutoMovieVector3 = Vector.subtract(
      Vector.add(vector(at, 0), readOffset(seconds, told)),
      centre,
    );
    return Vector.addScaled(
      Vector.scale(way, 1 / seconds),
      gravity,
      -seconds / 2,
    );
  }
  /** Where a flight is nearest to a place, or `null` when it cannot be stored. */
  function readPass(
    way: IFlightWay | null,
    { at }: AutoMoviePhysicsFlight.IWishPlace,
  ): IFlightPass | null {
    const written: IFlightPieces | null = way &&
      writeFlightPieces(body, way, distance, angle);
    return written &&
      listPasses(written.place, at, begins, way!.end).reduce((
      best,
      one,
    ) => (one.distance < best.distance ? one : best));
  }
  /**
   * The time to the last place over a place on the way, and the side to which a longer flight moves
   * beside that place.
   *
   * It is `null` when the last place alone tells the time. What that means for the other one is told
   * here, or judged on the flight where the begin is closed or where that flight passes it anyway.
   *
   * Two places that stand have one time, in closed form. Where one moves, or the body turns about a centre
   * beside its root, the time is searched at which the flight to the last place comes nearest to the
   * other one. What is stated of the begin beside both is one wish too many. When no such time does it, the
   * first in the text counts.
   */
  function findPassing(
    pass: AutoMoviePhysicsFlight.IWishPlace,
  ): { readonly time: IFlightTime; readonly along: IAutoMovieVector3 } | null {
    if (closed) return null;
    const moves = ({ coefficients }: IAutoMovieStagedCurve): boolean => coefficients.some(
      (value, at) => at % 4 !== 0 && value !== 0,
    );
    const stand: boolean = !moves(pass.at) && !moves(last.at);
    // Without a weight each time leads along the same straight line.
    if (weight === 0 && stand) return null;
    // Under forces that depend on the state a speed is judged on the flights.
    const bound: readonly AutoMoviePhysicsFlight.IWish[] = outside
      ? others.filter(({ type }) => type !== "speed")
      : others;
    const quiet: IFindingReport = report.open();
    const reach = (seconds: number): IFlightPass | null =>
      (seconds > 0 && seconds < Infinity
        ? readPass(
            prepareFreeWay(
              body,
              gravity,
              launch(join(aimPlace(seconds, quiet))),
              begins,
              begins + seconds,
              angle,
            ),
            pass,
          )
        : null);
    const free: number = findTime("prefers", bound, quiet).prefers;
    if ((reach(free)?.distance ?? Infinity) <= near) return null;
    const times: readonly number[] | null = stand && body.firm && Vector.length(turning) === 0
      ? passStill(pass)
      : passMoving(
          pass,
          free,
          (seconds) => reach(seconds)?.distance ?? Infinity,
        );
    if (!times) return null;

    const holds = (
      wish: AutoMoviePhysicsFlight.IWish,
      seconds: number,
    ): boolean => {
      const leaves: IAutoMovieVector3 = aimPlace(seconds, quiet);
      const [size, same]: [number, number] = [
        Vector.length(leaves),
        near / seconds,
      ];
      if (wish.type === "speed")
        return size >= wish.least - same &&
        size <= wish.most + same;
      if (wish.type === "direction") {
        const along: number = Vector.dot(leaves, wish.direction);
        return along > 0 &&
          Vector.length(Vector.addScaled(leaves, wish.direction, -along)) <= same;
      }
      const climb: number = Vector.dot(leaves, up);
      return wish.type !== "height" ||
        Math.abs((climb * Math.abs(climb)) / (2 * weight) - wish.above) <= near;
    };
    const seconds: number = times.find((one) => bound.every((wish) => holds(wish, one))) ??
      times[0];
    const lost: readonly AutoMoviePhysicsFlight.IWish[] = bound.filter(
      (wish) => !holds(wish, seconds),
    );
    if (lost.length > 0) {
      const leads: boolean = wishes.indexOf(pass) < wishes.indexOf(lost[0]);
      const names: readonly number[] = lost.map(({ statement }) => statement);
      const drops: readonly number[] = leads ? names : [pass.statement];
      report.tell(
        "conflict",
        [pass.statement, last.statement, ...names, seconds],
        "one begin for all that is stated",
        `The flight over the place of statement ${pass.statement} to that of statement ${last.statement} lasts ${seconds} seconds and leaves with ${Vector.length(aimPlace(seconds, quiet))} metres per second, which is not what statement ${names.join(" and ")} asks for. Statement ${drops.join(" and ")} is left out.`,
        "Drop one of the statements, or move one of the places.",
        drops,
      );
      if (!leads) return null;
    }
    const [before, after]: readonly (IFlightPass | null)[] = [1 - TRIAL, 1 + TRIAL].map(
      (share) => reach(share * seconds),
    );
    const way: IAutoMovieVector3 = before && after
      ? Vector.subtract(vector(after.offset, 0), vector(before.offset, 0))
      : zero;
    const size: number = Vector.length(way);
    return {
      time: {
        least: seconds,
        most: seconds,
        prefers: seconds,
        several: times.length > 1,
      },
      along: size === 0 ? up : Vector.scale(way, 1 / size),
    };
  }
  /** Tell that a place on the way is on no flight to the last one, which then leads alone. */
  function passNone(
    pass: AutoMoviePhysicsFlight.IWishPlace,
    value: readonly number[],
    expected: string,
    reason: string,
    fix: string,
  ): null {
    report.tell(
      "conflict",
      [pass.statement, last.statement, ...value],
      expected,
      `No flight to the place of statement ${last.statement} passes that of statement ${pass.statement}${reason}. The body flies to the last one.`,
      fix,
      [pass.statement],
    );
    return null;
  }
  /** The times of the flight over a place, where one of both moves or the root turns about the centre of mass. */
  function passMoving(
    pass: AutoMoviePhysicsFlight.IWishPlace,
    free: number,
    read: (seconds: number) => number,
  ): readonly number[] | null {
    const at: Float64Array = new Float64Array(6);
    for (const [index, place] of [pass, last].entries())
      Cubic.readStagedCurve(place.at, begins, "right", at, null, 3 * index);
    const far: number = Math.max(
      ...[0, 3].map((index) => Vector.distance(vector(at, index), start.place)),
    );
    const found = listPassingTimes(
      free > 0 && free < Infinity
        ? free
        : weight > 0 && far > 0
          ? Math.sqrt((2 * far) / weight)
          : 1,
      read,
    );
    const met: readonly number[] = found.filter(({ distance: miss }) => miss <= near).map(
      ({ seconds }) => seconds,
    );
    if (met.length > 0) return met;
    const nearest: number = found.reduce(
      (least, { distance: miss }) => Math.min(least, miss),
      Infinity,
    );
    return passNone(
      pass,
      nearest < Infinity ? [nearest] : [],
      `a distance of at most ${near} metres`,
      nearest < Infinity ? ` nearer than ${nearest} metres` : "",
      "Move one of the places, or state the second at which it reaches one of them.",
    );
  }
  /** The time of the flight over a place, where both stand. */
  function passStill(
    pass: AutoMoviePhysicsFlight.IWishPlace,
  ): readonly number[] | null {
    const [inner, outer]: readonly IAutoMovieVector3[] = [pass, last].map(
      ({ at }) => {
        const own: Float64Array = new Float64Array(3);
        Cubic.readStagedCurve(at, begins, "right", own);
        return Vector.subtract(vector(own, 0), start.place);
      },
    );
    const flat = (one: IAutoMovieVector3): IAutoMovieVector3 => Vector.addScaled(
      one,
      up,
      -Vector.dot(one, up),
    );
    const level: IAutoMovieVector3 = flat(outer);
    if (Vector.length(level) <= near && Vector.length(flat(inner)) <= near) {
      // Straight up and down again: the slowest begin turns at the place.
      const [top, end]: readonly number[] = [inner, outer].map((one) =>
        Vector.dot(one, up),
      );
      if (top > Math.max(0, end))
        return [Math.sqrt((2 * top) / weight) + Math.sqrt((2 * (top - end)) / weight)];
    }
    const share: number = Vector.dot(flat(inner), level) /
      Vector.dot(level, level);
    const above: number = Vector.dot(inner, up) - share * Vector.dot(outer, up);
    if (
      !(share > 0 &&
      share < 1 &&
      above > 0) ||
      Vector.distance(flat(inner), Vector.scale(level, share)) > near
    )
      return passNone(pass, [], "a place on the way above the straight line to the last one", "", "Put it above the straight line between begin and end, and between both.");
    return [Math.sqrt((2 * above) / (weight * share * (1 - share)))];
  }

  let time: IFlightTime | null = null;
  let passing: ReturnType<typeof findPassing> = null;
  let arrival: number | null = null;
  let speed: IAutoMovieVector3 = closed ?? zero;
  const bounds = others.filter((wish) => wish.type === "speed");
  let height = others.find((wish) => wish.type === "height");
  let direction = others.find((wish) => wish.type === "direction");
  if (aims) {
    if (timed) arrival = timed.second! - begins;
    else if (!outside || !closed) {
      // Forces change the speed that a time needs, so its bounds are judged on the flights.
      const free: boolean = outside !== null;
      if (places.length > 1) passing = findPassing(places[places.length - 2]);
      time =
        passing?.time ?? findTime("prefers", free ? others.filter((
        { type },
      ) => type !== "speed") : others, report);
      arrival = time.prefers;
      if (places.length === 1 && !free) {
        // Each end of the range has its own turn at the arrival. What is wrong is told already.
        const quiet: IFindingReport = report.open();
        const { least, most }: IFlightTime = time;
        const ends = (one: number): boolean => one > 0 &&
          one < Infinity &&
          one !== arrival;
        time = {
          ...time, least: ends(least) ? findTime("least", others, quiet).least : least, most: ends(most) ? findTime("most", others, quiet).most : most,
        };
      }
    }
    if (!closed && arrival !== null) speed = aimPlace(arrival, report);
  } else if (!closed) {
    if (height && direction && Vector.dot(direction.direction, up) <= 0) {
      const drops: AutoMoviePhysicsFlight.IWish = others.indexOf(height) < others.indexOf(direction)
        ? direction
        : height;
      report.tell(
        "conflict",
        [height.statement, direction.statement],
        "a direction that rises",
        `The direction of statement ${direction.statement} does not rise, and statement ${height.statement} asks for a highest place above the begin. Statement ${drops.statement} is left out.`,
        "Raise the direction, or drop the height.",
        [drops.statement],
      );
      if (drops === height) height = undefined;
      else direction = undefined;
    }
    if (height)
      speed =
        Vector.scale(direction?.direction ?? up, Math.sqrt(2 * weight * height.above) / (direction ? Vector.dot(direction.direction, up) : 1));
    else if (direction || bounds.length > 0) {
      const statements: readonly number[] = others.map(
        ({ statement }) => statement,
      );
      if (!direction)
        report.tell("missing", [...statements, slow], "a direction beside the speed", `The begin has a speed and nothing tells its direction. The body leaves ${weight === 0 ? "along the axis y" : "against its weight"} with ${slow} metres per second.`, "State its direction, or a place that it gets to.");
      else if (bounds.length === 0)
        report.tell("missing", [...statements, slow], "a speed beside the direction", `The begin has a direction and nothing tells its speed. The body leaves with ${slow} metres per second.`, "State its speed, or a place that it gets to.");
      speed =
        Vector.scale(direction?.direction ?? (weight === 0 ? { x: 0, y: 1, z: 0 } : up), slow);
    }
  }
  /** The begin with what decided it and what nobody did. */
  const answer = (values: ArrayLike<number>): IFlightAim => {
    const size: number = Vector.length(vector(values, 0));
    const same: number = arrival === null ? 0 : near / arrival;
    const binding = bounds.filter(
      ({ least, most }) => size <= least + same || size >= most - same,
    );
    const by: readonly AutoMoviePhysicsFlight.IWish[] = closed
      ? []
      : timed
        ? [timed]
        : [
            ...places.slice(-2),
            ...others.filter(({ type }) => type !== "speed"),
            ...binding,
          ];
    const chosen: ("speed" | "time" | "turning")[] = [];
    if (
      !closed &&
      (aims ? !timed && time !== null && time.least < time.most : !height && !(direction && slow === fast))
    )
      chosen.push("speed");
    if (!closed && time?.several) chosen.push("time");
    if (!start.turning && !turned) chosen.push("turning");
    return {
      state: launch(values),
      arrival,
      time,
      chosen,
      sensitivity,
      decides: {
        speed: by.map(({ statement }) => statement).filter(
          (statement) => !report.left.has(statement),
        ),
        turning: turned && !start.turning ? [turned.statement] : [],
      },
    };
  };
  if (!outside) return answer(join(speed));

  // The forces push both ends off. The begin so far is the first guess.
  const opens: readonly [boolean, boolean] = [
    !closed && aims && arrival !== 0,
    target !== null,
  ];
  const shot = aimForced(given, {
    begins,
    launch,
    open: opens,
    place: opens[0] ? last.at : null,
    attitude: target ? { second: turned!.second, target } : null,
  });
  /** Tell that a search ended before its end was met. Its best begin is taken. */
  const unmet = (type: "loose" | "spent", miss: number): void => {
    const left: readonly number[] = [...(opens[0] ? [last] : []), ...(target ? [turned!] : []), ...(height ? [height] : []), ...(direction ? [direction] : [])].map(
      ({ statement }) => statement,
    );
    const value: readonly number[] = miss < Infinity
      ? [...left, miss * distance]
      : left;
    const far: string = miss < Infinity
      ? `The best one misses by ${miss} times what counts as met.`
      : "None of its flights could be followed.";
    if (type === "loose")
      report.tell("conflict", value, "a begin that decides the end", `Under the forces that act on the body its end no longer follows its begin, so no begin brings it to statement ${left.join(" and ")}. ${far}`, "Shorten the time, or make the forces weaker.", left);
    else
      report.tell("undecided", value, `a miss of at most ${distance} metres`, `The begin that brings the body to statement ${left.join(" and ")} was not found. ${far}`, "State the second of the arrival, or a place that is nearer.", left);
  };
  if (!aims && height && !closed) {
    // Drag takes a share of the height. The speed is raised along its line until it is right.
    let [now, before]: [number, readonly [number, number] | null] = [1, null];
    let [best, miss]: [Float64Array, number] = [join(speed), Infinity];
    for (let round: number = 0; round < ROUNDS; ++round) {
      const own: Float64Array = join(Vector.scale(speed, now));
      const found: IFlightWay | null = shot.fly(
        own,
        (4 * now * Vector.length(speed)) / weight,
      );
      if (!found) break;
      const off: number = readTop(found, up) - height.above;
      if (Math.abs(off) < miss) [best, miss] = [own, Math.abs(off)];
      if (miss <= distance) return answer(best);
      const next: number = before && off !== before[1]
        ? now - (off * (now - before[0])) / (off - before[1])
        : now * (1 + 1 / 64);
      before = [now, off];
      now = Math.min(2 * now, Math.max(now / 2, next));
    }
    unmet("spent", miss / distance);
    return answer(best);
  }
  if (!opens[0] && !opens[1]) return answer(join(speed));
  let values: Float64Array = join(speed);
  if (time && arrival !== null && opens[0]) {
    const across: IAutoMovieVector3 = direction
      ? Vector.cross(
          Vector.cross(direction.direction, gravity),
          direction.direction,
        )
      : zero;
    const normal: IAutoMovieVector3 = Vector.length(across) === 0
      ? across
      : Vector.scale(across, 1 / Vector.length(across));
    const guess: number = arrival;
    const { several } = time;
    const top: number = height?.above ?? 0;
    const reach = (bound: number): ((own: Float64Array) => number) => (own) => ((Vector.length(vector(own, 0)) -
      bound) *
      guess) /
      distance;
    // A flight that cannot be stored is told where it is followed, and is not corrected here.
    const best = passing
      ? shot.fit(
          (_, way) => Vector.dot(vector(readPass(way, places[places.length - 2])?.offset ?? [0, 0, 0], 0), passing!.along) / distance,
          guess,
          values,
        )
      : height
        ? shot.fit(
            (_, way) => (readTop(way, up) - top) / distance,
            guess,
            values,
          )
        : direction
          ? shot.fit(
              (own) => (Vector.dot(vector(own, 0), normal) * guess) / distance,
              guess,
              values,
            )
          : shot.fit("slowest", guess, values);
    if (best.type !== "met") unmet(best.type, best.miss);
    ({ values } = best);
    let prefers: number = best.time;
    const ends: [number, number] = [best.time, best.time];
    const least: number = Vector.length(vector(values, 0));
    // A speed that shifts the end by less than what counts as met is the same speed.
    const same: number = near / best.time;
    if (
      least > fast + same ||
      (passing ||
      height ||
      direction) && least < slow - same
    )
      report.tell("conflict", [last.statement, ...others.map(({ statement }) => statement), least], `a speed from ${slow} to ${fast} metres per second`, `Under the forces that act on the body, the place of statement ${last.statement} ${passing || height || direction ? "asks for" : "is reached with no less than"} ${least} metres per second. This speed is taken.`, "Allow this speed, or bring the place nearer.", bounds.map((
        { statement },
      ) => statement));
    else if (!passing && !height && !direction && best.type === "met") {
      // Without forces the same share above the slowest speed has these times.
      const share: number = Vector.length(speed) / least;
      ends[0] = 0;
      ends[1] = Infinity;
      for (const [side, bound] of [fast, slow].entries()) {
        if (bound === Infinity || bound <= least) continue;
        const plain: IFlightTime = findTime(
          side === 0 ? "least" : "most",
          [
            {
              type: "speed",
              statement: last.statement,
              least: 0,
              most: bound * share,
            },
          ],
          report.open(),
        );
        const from: number = side === 0 ? plain.least : plain.most;
        const end = shot.fit(reach(bound), from, join(aimPlace(from, report)));
        ends[side] = end.time;
        if (end.type !== "met")
          report.tell("undecided", [...bounds.map(({ statement }) => statement), end.time], `the time of the flight with ${bound} metres per second`, `Under the forces that act on the body, the time in which it gets to the place of statement ${last.statement} with ${bound} metres per second was not found. ${end.time} seconds come nearest.`, "State the second of the arrival, or widen the speed.");
        else if (side === 1) {
          ({ values } = end);
          prefers = end.time;
        }
      }
    }
    time = { least: ends[0], most: ends[1], prefers, several };
    arrival = prefers;
  } else {
    const found = shot.solve(
      arrival !== null && arrival > 0 ? arrival : turned!.second - begins,
      values,
    );
    if (found.type !== "met") unmet(found.type, found.miss);
    ({ values } = found);
  }
  return answer(values);
}

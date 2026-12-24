import {
  AutoMovieGeometryCubicPieceOperations as Cubic,
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryQuaternion as Quaternion,
  AutoMovieGeometryVector3 as Vector,
} from "@automovie/geometry";
import type { IAutoMovieQuaternion, IAutoMovieStagedCurve, IAutoMovieStagingResult, IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMoviePhysicsFlight } from "../../services/AutoMoviePhysicsFlight";
import { refuseInfluence } from "../influence/refuseInfluence";
import type { IFlightAim } from "./IFlightAim";
import type { IFlightCase } from "./IFlightCase";
import type { IFlightTime } from "./IFlightTime";
import type { IFlightWay } from "./IFlightWay";
import { STATE } from "./STATE";
import { aimForced } from "./aimForced";
import { findFlightTime } from "./findFlightTime";
import { prepareFreeWay } from "./prepareFreeWay";
import { readTop } from "./readTop";
import { solveTurn } from "./solveTurn";
import { writeRoot } from "./writeRoot";

/** Greatest number of times that the turn at the end is brought in line with the time. */
const ROUNDS: number = 12;

/** Share of what counts as met within which two rounds are one. */
const SAME: number = 1 / 1024;

/**
 * Find how a body has to leave so that its wishes come true.
 *
 * Its attitude is first, because it decides where the centre of mass lies when the root
 * gets to its place. The speed follows from the way and the time. Forces that depend on
 * its state then correct both by flights.
 *
 * A closed speed beside such forces has no arrival, because only its flight tells it.
 *
 * What is left open takes the slowest begin. Of several places with a second the first in
 * the list is aimed at. Whether the others are met is judged on the finished flight.
 *
 * @param begins Second at which it leaves.
 */
export function aimFlight(
  producer: string,
  given: IFlightCase,
  start: AutoMoviePhysicsFlight.IState,
  wishes: readonly AutoMoviePhysicsFlight.IWish[],
  begins: number,
): IAutoMovieStagingResult<IFlightAim> {
  const { number, body, gravity, outside, distance, angle, near } = given;
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const vector = (from: ArrayLike<number>, at: number): IAutoMovieVector3 => ({ x: from[at], y: from[at + 1], z: from[at + 2] });
  const attitude: IAutoMovieQuaternion = Quaternion.normalize(start.attitude);
  const weight: number = Vector.length(gravity);
  const up: IAutoMovieVector3 = weight === 0 ? zero : Vector.scale(gravity, -1 / weight);
  const early = wishes.find((wish) => (wish.type === "place" || wish.type === "attitude") && wish.second !== null && wish.second <= begins);
  if (early)
    return refuseInfluence(producer, "range", [early.statement, begins], `a second after ${begins}`, `Statement ${early.statement} asks for something at or before the second ${begins} at which the body leaves.`, "Give it a later second, or state it of what holds the body.");

  const turned = wishes.find((wish) => wish.type === "attitude");
  const radians: number = Math3.radians(1);
  let turning: IAutoMovieVector3 = start.turning ? Vector.scale(start.turning, radians) : zero;
  let target: IAutoMovieQuaternion | null = null;
  let sensitivity: number | null = null;
  if (turned && !start.turning) {
    const own: Float64Array = new Float64Array(4);
    Cubic.readStagedCurve(turned.at, turned.second, "left", own);
    target = Quaternion.normalize({ x: own[0], y: own[1], z: own[2], w: own[3] });
    const found = solveTurn(producer, body, attitude, begins, turned, target, angle);
    if (!found.success) return found;
    turning = vector(found.value.turning, 0);
    ({ sensitivity } = found.value);
  }

  /** A state about the centre of mass. An open speed is that of this centre, a closed one that of the root. */
  const launch = (values: ArrayLike<number>): Float64Array => {
    const root: Float64Array = new Float64Array(STATE);
    const { x, y, z } = start.place;
    root.set([x, y, z, attitude.x, attitude.y, attitude.z, attitude.w]);
    if (start.velocity) root.set([start.velocity.x, start.velocity.y, start.velocity.z], 7);
    root.set([values[3], values[4], values[5]], 10);
    const state: Float64Array = writeRoot(body, begins, root, -1);
    if (!start.velocity) state.set([values[0], values[1], values[2]], 7);
    return state;
  };
  const join = (speed: IAutoMovieVector3): Float64Array => Float64Array.of(speed.x, speed.y, speed.z, turning.x, turning.y, turning.z);
  const first: Float64Array = launch(join(zero));
  const centre: IAutoMovieVector3 = vector(first, 0);
  const closed: IAutoMovieVector3 | null = start.velocity ? vector(first, 7) : null;
  /** Where the centre of mass lies from the root some seconds after the begin. */
  const readOffset = (seconds: number): IAutoMovieVector3 | null => {
    if (body.firm && Vector.distance(centre, start.place) === 0) return zero;
    if (seconds === 0 || seconds === Infinity) return Vector.subtract(centre, start.place);
    const way: IFlightWay | null = prepareFreeWay(body, zero, first, begins, begins + seconds, angle);
    if (!way) return null;
    const state: Float64Array = new Float64Array(STATE);
    way.read(begins + seconds, state);
    return Vector.subtract(vector(state, 0), vector(writeRoot(body, begins + seconds, state, 1), 0));
  };
  const lost = (): ReturnType<typeof refuseInfluence> =>
    refuseInfluence(producer, "missing", number, "an inertia about each axis", `The turning of body ${number} cannot be followed, because it has no inertia about some axis.`, "Give the body a solid with a volume, or state its inertia.");

  const places = wishes.filter((wish) => wish.type === "place");
  const timed = places.find(({ second }) => second !== null);
  const aims: boolean = places.length > 0;
  const last: AutoMoviePhysicsFlight.IWishPlace = timed ?? places[places.length - 1];
  // On the way over a touch the speed is another one than that of the straight flight, so what is stated of it is judged at the end.
  const bounces: boolean = aims && !closed && wishes.some(({ type }) => type === "touch");
  const others: readonly AutoMoviePhysicsFlight.IWish[] = bounces ? [] : wishes.filter(({ type }) => type === "speed" || type === "height" || type === "direction");

  /** The time to a place without a second, with the turn that the body has by then. */
  function findTime(pick: "least" | "most" | "prefers", wished: readonly AutoMoviePhysicsFlight.IWish[]): IAutoMovieStagingResult<IFlightTime> {
    let offset: IAutoMovieVector3 | null = readOffset(0);
    for (let round: number = 0; round < ROUNDS; ++round) {
      const found = findFlightTime(producer, {
        from: centre, velocity: closed, gravity, begins, target: { statement: last.statement, at: last.at }, offset: offset!, wishes: wished, tolerance: near,
      });
      if (!found.success) return found;
      const next: IAutoMovieVector3 | null = readOffset(found.value[pick]);
      if (!next) return lost();
      if (Vector.distance(next, offset!) <= SAME * distance) return found;
      offset = next;
    }
    return refuseInfluence(producer, "undecided", [last.statement, ROUNDS], "one turn at the time of the arrival", `The time of the flight to the place of statement ${last.statement} and the turn of the body at that time do not agree after ${ROUNDS} rounds.`, "State the second at which it arrives.");
  }
  /** The speed of the centre of mass that leads to the last place in a time. */
  function aimPlace(seconds: number): IAutoMovieVector3 | null {
    const at: Float64Array = new Float64Array(3);
    Cubic.readStagedCurve(last.at, begins + seconds, "left", at);
    const offset: IAutoMovieVector3 | null = readOffset(seconds);
    if (!offset) return null;
    const way: IAutoMovieVector3 = Vector.subtract(Vector.add(vector(at, 0), offset), centre);
    return Vector.addScaled(Vector.scale(way, 1 / seconds), gravity, -seconds / 2);
  }
  /** The time to the last place over a place on the way, both of which stand. */
  function findPassing(pass: AutoMoviePhysicsFlight.IWishPlace): IAutoMovieStagingResult<IFlightTime> {
    const moves = ({ coefficients }: IAutoMovieStagedCurve): boolean => coefficients.some((value, at) => at % 4 !== 0 && value !== 0);
    const pair: readonly number[] = [pass.statement, last.statement];
    if (moves(pass.at) || moves(last.at) || closed || others.length > 0)
      return refuseInfluence(producer, "unsupported", pair, "a second for one of both places", `Statements ${pair.join(" and ")} are two places without a second, and one of them moves or the begin is bound further.`, "State the second at which it reaches one of them.");
    const [inner, outer]: readonly IAutoMovieVector3[] = [pass, last].map(({ at }) => {
      const own: Float64Array = new Float64Array(3);
      Cubic.readStagedCurve(at, begins, "right", own);
      return Vector.subtract(vector(own, 0), start.place);
    });
    const flat = (one: IAutoMovieVector3): IAutoMovieVector3 => Vector.addScaled(one, up, -Vector.dot(one, up));
    const level: IAutoMovieVector3 = flat(outer);
    const share: number = Vector.dot(flat(inner), level) / Vector.dot(level, level);
    const above: number = Vector.dot(inner, up) - share * Vector.dot(outer, up);
    if (!(share > 0 && share < 1 && above > 0) || Vector.distance(flat(inner), Vector.scale(level, share)) > near)
      return refuseInfluence(producer, "conflict", pair, "a place on the way above the straight line to the last one", `No flight to the place of statement ${last.statement} passes that of statement ${pass.statement}.`, "Put it above the straight line between begin and end, and between both.");
    const seconds: number = Math.sqrt((2 * above) / (weight * share * (1 - share)));
    return { success: true, value: { least: seconds, most: seconds, prefers: seconds, several: false } };
  }

  let time: IFlightTime | null = null;
  let arrival: number | null = null;
  let speed: IAutoMovieVector3 = closed ?? zero;
  /** The bounds of a stated speed, and what else a statement fixes of the begin. */
  const bounds = others.filter((wish) => wish.type === "speed");
  const [slow, fast]: [number, number] = [Math.max(0, ...bounds.map(({ least }) => least)), Math.min(Infinity, ...bounds.map(({ most }) => most))];
  const height = others.find((wish) => wish.type === "height");
  const direction = others.find((wish) => wish.type === "direction");
  if (aims) {
    if (timed) arrival = timed.second! - begins;
    else if (!outside || !closed) {
      // Forces change the speed that a time needs, so its bounds are judged on the flights.
      const free: boolean = outside !== null;
      const found = places.length > 1 ? findPassing(places[places.length - 2]) : findTime("prefers", free ? others.filter(({ type }) => type !== "speed") : others);
      if (!found.success) return found;
      time = found.value;
      arrival = time.prefers;
      if (places.length === 1 && !free) {
        // Each end of the range has its own turn at the arrival.
        const [least, most] = [time.least, time.most].map((one, side) => (one === 0 || one === Infinity || one === arrival ? null : findTime(side === 0 ? "least" : "most", others)));
        if (least && !least.success) return least;
        if (most && !most.success) return most;
        time = { ...time, least: least?.value.least ?? time.least, most: most?.value.most ?? time.most };
      }
    }
    if (!closed && arrival !== null) {
      const aimed: IAutoMovieVector3 | null = aimPlace(arrival);
      if (!aimed) return lost();
      speed = aimed;
    }
  } else if (!closed) {
    if (height) {
      if (weight === 0)
        return refuseInfluence(producer, "conflict", height.statement, "a weight", `Statement ${height.statement} asks for a highest place, and nothing pulls the body down.`, "State its speed or a place.");
      const steep: number = direction ? Vector.dot(direction.direction, up) : 1;
      if (steep <= 0)
        return refuseInfluence(producer, "conflict", [height.statement, direction!.statement], "a direction that rises", `The direction of statement ${direction!.statement} does not rise, and statement ${height.statement} asks for a highest place above the begin.`, "Raise the direction, or drop the height.");
      speed = Vector.scale(direction?.direction ?? up, Math.sqrt(2 * weight * height.above) / steep);
    } else if (direction && bounds.length > 0) speed = Vector.scale(direction.direction, slow);
    else if (direction || bounds.length > 0) {
      const [named, open]: readonly [string, string] = direction ? ["direction", "speed"] : ["speed", "direction"];
      return refuseInfluence(producer, "missing", others.map(({ statement }) => statement), `a ${open} beside the ${named}`, `The begin has a ${named} and nothing tells its ${open}.`, `State its ${open}, or a place that it gets to.`);
    }
  }
  /** The answer with what decided it and what nobody did. */
  const answer = (values: ArrayLike<number>): IAutoMovieStagingResult<IFlightAim> => {
    const size: number = Vector.length(vector(values, 0));
    const same: number = arrival === null ? 0 : near / arrival;
    const binding = bounds.filter(({ least, most }) => size <= least + same || size >= most - same);
    const by: readonly AutoMoviePhysicsFlight.IWish[] = closed ? [] : timed ? [timed] : [...places.slice(-2), ...others.filter(({ type }) => type !== "speed"), ...binding];
    const chosen: ("speed" | "time" | "turning")[] = [];
    if (!closed && (aims ? !timed && time !== null && time.least < time.most : !height && !(direction && slow === fast))) chosen.push("speed");
    if (!closed && time?.several) chosen.push("time");
    if (!start.turning && !turned) chosen.push("turning");
    return {
      success: true,
      value: {
        state: launch(values), arrival, time, chosen, sensitivity,
        decides: { speed: by.map(({ statement }) => statement), turning: turned && !start.turning ? [turned.statement] : [] },
      },
    };
  };
  if (!outside) return answer(join(speed));

  // The forces push both ends off. The begin so far is the first guess.
  const opens: readonly [boolean, boolean] = [!closed && aims, target !== null];
  const shot = aimForced(given, {
    begins, launch, open: opens, place: opens[0] ? last.at : null, attitude: target ? { second: turned!.second, target } : null,
  });
  const refuse = (type: "met" | "loose" | "spent", miss: number): ReturnType<typeof refuseInfluence> => {
    const statements: readonly number[] = [...(aims ? [last.statement] : []), ...(turned ? [turned.statement] : []), ...others.map(({ statement }) => statement)];
    return type === "loose"
      ? refuseInfluence(producer, "conflict", statements, "a begin that decides the end", `Under the forces that act on the body its end no longer follows its begin, so no begin brings it to statement ${statements.join(" and ")}.`, "Shorten the time, or make the forces weaker.")
      : refuseInfluence(producer, "undecided", [...statements, miss * distance], `a miss of at most ${distance} metres`, `The begin that brings the body to statement ${statements.join(" and ")} was not found. The best one misses by ${miss} times what counts as met.`, "State the second of the arrival, or a place that is nearer.");
  };
  if (!aims && height && !closed) {
    // Drag takes a share of the height. The speed is raised along its line until it is right.
    let [now, before]: [number, readonly [number, number] | null] = [1, null];
    for (let round: number = 0; round < ROUNDS; ++round) {
      const own: Float64Array = join(Vector.scale(speed, now));
      const found: IFlightWay | null = shot.fly(own, (4 * now * Vector.length(speed)) / weight);
      if (!found) break;
      const miss: number = readTop(found, up) - height.above;
      if (Math.abs(miss) <= distance) return answer(own);
      const next: number = before && miss !== before[1] ? now - (miss * (now - before[0])) / (miss - before[1]) : now * (1 + 1 / 64);
      before = [now, miss];
      now = Math.min(2 * now, Math.max(now / 2, next));
    }
    return refuse("spent", Math.abs(before?.[1] ?? 0) / distance);
  }
  if (!opens[0] && !opens[1]) return answer(join(speed));
  let values: Float64Array = join(speed);
  if (time && arrival !== null && opens[0]) {
    const across: IAutoMovieVector3 = direction ? Vector.cross(Vector.cross(direction.direction, gravity), direction.direction) : zero;
    const normal: IAutoMovieVector3 = Vector.length(across) === 0 ? across : Vector.scale(across, 1 / Vector.length(across));
    const guess: number = arrival;
    const { several } = time;
    const reach = (bound: number): ((own: Float64Array) => number) => (own) => ((Vector.length(vector(own, 0)) - bound) * guess) / distance;
    const best = height ? shot.fit((_, way) => (readTop(way, up) - height.above) / distance, guess, values)
      : direction ? shot.fit((own) => (Vector.dot(vector(own, 0), normal) * guess) / distance, guess, values)
        : shot.fit("slowest", guess, values);
    if (best.type !== "met") return refuse(best.type, best.miss);
    ({ values } = best);
    time = { least: best.time, most: best.time, prefers: best.time, several };
    const least: number = Vector.length(vector(values, 0));
    // A speed that shifts the end by less than what counts as met is the same speed.
    const same: number = near / best.time;
    if (least > fast + same || (height || direction) && least < slow - same)
      return refuseInfluence(producer, "conflict", [last.statement, ...others.map(({ statement }) => statement), least], `a speed from ${slow} to ${fast} metres per second`, `Under the forces that act on the body, the place of statement ${last.statement} ${height || direction ? "asks for" : "is reached with no less than"} ${least} metres per second.`, "Allow this speed, or bring the place nearer.");
    if (!height && !direction) {
      // Without forces the same share above the slowest speed has these times.
      const share: number = Vector.length(speed) / least;
      const ends: [number, number] = [0, Infinity];
      for (const [side, bound] of [fast, slow].entries()) {
        if (bound === Infinity || bound <= least) continue;
        const plain = findTime(side === 0 ? "least" : "most", [{ type: "speed", statement: last.statement, least: 0, most: bound * share }]);
        if (!plain.success) return plain;
        const from: number = side === 0 ? plain.value.least : plain.value.most;
        const begin: IAutoMovieVector3 | null = aimPlace(from);
        if (!begin) return lost();
        const end = shot.fit(reach(bound), from, join(begin));
        if (end.type !== "met") return refuse(end.type, end.miss);
        ends[side] = end.time;
        if (side === 1) ({ values } = end);
      }
      time = { least: ends[0], most: ends[1], prefers: slow > least ? ends[1] : best.time, several };
    }
    arrival = time.prefers;
  } else {
    const found = shot.solve(arrival ?? turned!.second - begins, values);
    if (found.type !== "met") return refuse(found.type, found.miss);
    ({ values } = found);
  }
  return answer(values);
}

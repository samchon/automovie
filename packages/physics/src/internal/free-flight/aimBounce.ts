import {
  AutoMovieGeometryCurve,
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IFlightCase } from "./IFlightCase";
import type { IFlightTouch } from "./IFlightTouch";
import type { IFlown } from "./IFlown";
import { STATE } from "./STATE";
import { fallFreely } from "./fallFreely";
import { prepareAiming } from "./prepareAiming";
import { readGap } from "./readGap";
import { readWays } from "./readWays";
import { walkFlight } from "./walkFlight";
import { writeRoot } from "./writeRoot";

/**
 * Find the slowest begin with which a body gets to a place after it bounced off a solid.
 *
 * With the nearest face of the solid taken as endless and smooth, the second `t` of the
 * touch is a root of one cubic. For the heights `a` and `b` of both ends above the face,
 * the pull `g` towards it, the rebound `e` and the time `T` it is
 *
 * `e (a + g t² / 2) (T - t) - g t (T - t)² / 2 - b t = 0`.
 *
 * Friction, spin, other forces and the end of the face carry the flight off that way. What it then misses
 * corrects the place at which it is aimed.
 *
 * The flight of a body that is no ball, or that meets something which answers too, ends at the touch, and
 * what follows is found with both sides together. It is sent to the touch from which a ball as wide
 * towards the face would get to the place, and that is told. One that sticks does not fly on. Then
 * the touch or the place counts, whichever is stated first. What a body goes through leaves its way
 * as it is.
 *
 * @param begin State about the centre of mass. Its speed is found.
 * @param target Place of the root.
 * @param time Seconds until it gets there.
 * @param leads Whether the touch is stated before the place.
 * @returns The state with the speed that comes nearest, and whether other begins do the
 *   same. `null` when it is sent straight to its place. Whatever is not done is told, but for what
 *   the finished flight shows.
 */
export function aimBounce(
  given: IFlightCase,
  begin: Float64Array,
  begins: number,
  { statement, solid }: { readonly statement: number; readonly solid: number },
  target: { readonly statement: number; readonly at: IAutoMovieStagedCurve },
  time: number,
  leads: boolean,
): {
  readonly state: Float64Array;
  readonly several: boolean;
  readonly trial?: { readonly flight: IFlown; readonly report: IFlightCase["report"] };
} | null {
  const { report, body, ball, gravity, outside, solids, meets, distance } = given;
  const statements: readonly number[] = [statement, target.statement];
  if (time <= 0) return null;
  if (!meets.includes(solid)) {
    report.tell(
      "missed",
      [statement, solid],
      "a touch",
      `Statement ${statement} asks for a touch on the way to statement ${target.statement}. The body and solid ${solid} have no faces that meet, or the pair states that they go through each other. The body is sent straight to its place.`,
      "Give both a shape, and the pair a response or a resistance.",
      [statement],
    );
    return null;
  }
  const { response, keeps } = solids[solid];
  if (response === null) return null;
  if (response === "sticks" && !leads) {
    report.tell(
      "conflict",
      [...statements, solid],
      "a solid that lets it fly on",
      `The body sticks to solid ${solid}, so it cannot meet it on the way to the place of statement ${target.statement}. It is sent straight to its place.`,
      "Give the pair a rebound, or leave out the touch.",
      [statement],
    );
    return null;
  }
  const vector = (from: ArrayLike<number>, at: number): IAutoMovieVector3 => ({
    x: from[at],
    y: from[at + 1],
    z: from[at + 2],
  });
  const root: Float64Array = writeRoot(body, begins, begin, 1);
  const lever: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
    vector(begin, 0),
    vector(root, 0),
  );
  const place: Float64Array = new Float64Array(3);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(target.at, begins + time, "left", place);
  const [from, to]: [IAutoMovieVector3, IAutoMovieVector3] = [
    vector(begin, 0),
    AutoMovieGeometryVector3.add(vector(place, 0), lever),
  ];

  // The face that lies nearest to the middle of the way.
  const middle: Float64Array = root.slice();
  for (let axis: number = 0; axis < 3; ++axis)
    middle[axis] = (root[axis] + place[axis]) / 2;
  const { point, gap, normal: [x, y, z] }: IFlightTouch = readGap(
    given,
    middle,
    solid,
    begins + time / 2,
  );
  if (gap === Infinity) return null;
  const normal: IAutoMovieVector3 = { x, y, z };
  // The point that is read lies on the body, and the face below it by the gap.
  const face: IAutoMovieVector3 = AutoMovieGeometryVector3.addScaled(
    vector(point, 0),
    normal,
    -gap,
  );
  const between: IAutoMovieVector3 = AutoMovieGeometryVector3.add(vector(middle, 0), lever);
  /** How far the body reaches from its centre of mass towards the face. */
  const wide: number = ball ??
    AutoMovieGeometryVector3.dot(AutoMovieGeometryVector3.subtract(between, vector(point, 0)), normal);
  const launch = (speed: IAutoMovieVector3): Float64Array => {
    const state: Float64Array = begin.slice();
    state.set([speed.x, speed.y, speed.z], 7);
    return state;
  };
  /** The begin that brings the centre of mass in some seconds to where it gets under its weight alone. */
  const arrive = (
    seconds: number,
    first: IAutoMovieVector3,
  ): Float64Array => {
    if (!outside) return launch(first);
    const wanted: IAutoMovieVector3 = AutoMovieGeometryVector3.addScaled(
      AutoMovieGeometryVector3.addScaled(from, first, seconds),
      gravity,
      (seconds * seconds) / 2,
    );
    const own: Float64Array = new Float64Array(STATE);
    const correct = prepareAiming([1, 1, 1]);
    let speed: IAutoMovieVector3 = first;
    let [least, best]: [number, IAutoMovieVector3] = [Infinity, first];
    for (let round: number = 0; round < ROUNDS && least > distance; ++round) {
      if (correct.visit(speed.x, speed.y, speed.z) >= 0) break;
      given.work?.debit("attempts");
      if (round > 0) given.work?.debit("renewals");
      readWays(
        // The begin that is chosen is flown again, and tells then what its forces leave open.
        fallFreely({ ...given, report: report.open() }, launch(speed), begins, begins + seconds),
        begins + seconds,
        own,
      );
      const miss: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(wanted, vector(own, 0));
      const far = AutoMovieGeometryVector3.length(miss);
      if (far < least) [least, best] = [far, speed];
      if (least <= distance || round + 1 === ROUNDS) break;
      speed = vector(
        correct([speed.x, speed.y, speed.z], [miss.x / seconds, miss.y / seconds, miss.z / seconds]),
        0,
      );
    }
    if (least > distance)
      report.tell("undecided", [...statements, least], `a miss of at most ${distance} metres`, `No begin was found that brings the body to solid ${solid} under the forces that act on it. The best one misses the touch by ${least} metres.`, "Name a solid that is nearer, or change the time.");
    return launch(best);
  };
  if (response === "sticks") {
    const way: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
      AutoMovieGeometryVector3.addScaled(between, normal, -gap),
      from,
    );
    const weight: number = AutoMovieGeometryVector3.length(gravity);
    // The slowest begin that gets there, unless the place asks for more haste.
    const seconds: number = weight === 0
      ? time
      : Math.min(time, Math.sqrt((2 * AutoMovieGeometryVector3.length(way)) / weight));
    report.tell(
      "conflict",
      [...statements, solid],
      "a solid that lets it fly on",
      `The body sticks to solid ${solid}, so it does not get from there to the place of statement ${target.statement}. It is sent to the solid.`,
      "Give the pair a rebound, or leave out the place.",
      [target.statement],
    );
    if (seconds <= 0) return null;
    return {
      state: arrive(
        seconds,
        AutoMovieGeometryVector3.addScaled(AutoMovieGeometryVector3.scale(way, 1 / seconds), gravity, -seconds / 2),
      ),
      several: false,
    };
  }
  const { restitution } = response;
  const pull: number = -AutoMovieGeometryVector3.dot(gravity, normal);
  const rise = (one: IAutoMovieVector3): number =>
    AutoMovieGeometryVector3.dot(AutoMovieGeometryVector3.subtract(one, face), normal) - wide;
  const above: number = rise(from);
  if (above < 0 || rise(to) < 0) {
    report.tell(
      "conflict",
      [...statements, solid],
      "both ends on one side of the face",
      `The begin or the place of statement ${target.statement} lies behind the face of solid ${solid}, which the body shall meet on the way. It is sent straight to its place.`,
      "Put both on the same side, or name another solid.",
      [statement],
    );
    return null;
  }
  /** The touches from which it gets to a place, the slowest begin first. */
  const list = (
    end: IAutoMovieVector3,
  ): readonly { readonly second: number; readonly speed: IAutoMovieVector3 }[] => {
    const below: number = rise(end);
    /** Metres that the pull alone moves it in the whole time. */
    const fall: number = (pull * time * time) / 2;
    const level: IAutoMovieVector3 = AutoMovieGeometryVector3.addScaled(
      AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.subtract(end, from), 1 / time),
      gravity,
      -time / 2,
    );
    // Without a normal pull, the equation is linear in the time fraction.
    // Solving it directly avoids rounding the two interior Bernstein controls.
    const raised: number = restitution * above;
    const total: number = raised + below;
    const roots = pull === 0 && raised > 0 && below > 0 && Number.isFinite(total)
      ? [raised / total]
      : AutoMovieGeometryCurve.rootsCubicBernstein64([
          raised,
          (2 * restitution * above - fall - below) / 3,
          (restitution * (above + fall) - 2 * below) / 3,
          -below,
        ]);
    return roots.flatMap((part) => {
      const second: number = time * part;
      if (part <= 0 || part >= 1 - 1 / 1_048_576) return [];
      return [{
        second,
        speed: AutoMovieGeometryVector3.addScaled(level, normal, (pull * second) / 2 - above / second - AutoMovieGeometryVector3.dot(level, normal)),
      }];
    }).sort((a, b) => AutoMovieGeometryVector3.length(a.speed) - AutoMovieGeometryVector3.length(b.speed));
  };
  const guesses = list(to);
  if (guesses.length === 0) {
    report.tell(
      "conflict",
      [...statements, restitution],
      "a rebound that carries it on",
      `With a rebound of ${restitution} no bounce off solid ${solid} brings the body to the place of statement ${target.statement} in ${time} seconds. It is sent straight to its place.`,
      "Raise the rebound, or change the time.",
      [statement],
    );
    return null;
  }

  const several: boolean = guesses.length > 1;
  if (ball === null || !keeps) {
    const [{ second, speed }] = guesses;
    report.tell(
      "undecided",
      [...statements, solid],
      "a touch that alone decides how it flies on",
      `${ball === null ? "The body is no ball around its centre of mass" : `Solid ${solid} answers to the touch`}, so its flight ends at solid ${solid} and what follows is found with both sides together. It is sent to the touch from which a ball as wide would get to the place of statement ${target.statement}.`,
      "State the second of the touch and the way behind it, or give the pair a rebound that a ball can show.",
    );
    return { state: arrive(second, speed), several };
  }
  let least = Infinity;
  let nearest: ReturnType<typeof aimBounce> = null;
  const endpoint = new Float64Array(STATE);
  for (const guess of guesses) {
    const correct = prepareAiming([1, 1, 1]);
    let aim: IAutoMovieVector3 = to;
    let shot: (typeof guesses)[number] | undefined = guess;
    for (let round: number = 0; round < ROUNDS && shot; ++round) {
      const { speed, second } = shot;
      if (correct.visit(aim.x, aim.y, aim.z, second, speed.x, speed.y, speed.z) >= 0) break;
      given.work?.debit("attempts");
      if (round > 0) given.work?.debit("renewals");
      const state: Float64Array = launch(shot.speed);
      const trialReport = report.open();
      const flight: IFlown = walkFlight(
        { ...given, report: trialReport },
        state,
        begins,
        begins + time,
      );
      const { stopped, touches, ways } = flight;
      if (stopped || !touches.some((touch) => touch.solid === solid)) break;
      // Only the point at arrival enters the correction. Read the last
      // incoming arc on the same side as the completed movement.
      const last = ways[ways.length - 1];
      if (!last || last.end !== begins + time) break;
      last.read(last.end, endpoint, "left");
      const own = writeRoot(body, last.end, endpoint, 1);
      const miss: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
        vector(place, 0),
        vector(own, 0),
      );
      const far: number = AutoMovieGeometryVector3.length(miss);
      if (far < least) {
        least = far;
        nearest = { state, several, trial: { flight, report: trialReport } };
      }
      if (far <= distance) return nearest;
      if (round + 1 === ROUNDS) break;
      aim = vector(correct([aim.x, aim.y, aim.z], [miss.x, miss.y, miss.z], touches), 0);
      const before: number = shot.second;
      shot = undefined;
      for (const candidate of list(aim))
        if (!shot || Math.abs(candidate.second - before) < Math.abs(shot.second - before)) shot = candidate;
    }
  }
  if (nearest)
    report.tell("undecided", [...statements, least], `a miss of at most ${distance} metres`, `No begin was found that brings the body over solid ${solid} to the place of statement ${target.statement}. The best one misses by ${least} metres.`, "Name a solid that lies freely between both, or change the time.", [target.statement]);
  else
    report.tell("undecided", [...statements, solid], "a flight that goes on from the touch", `No begin was found with which the body meets solid ${solid} and flies on to the place of statement ${target.statement}. It is sent straight to its place.`, "Name a solid that lies freely between both, or change the time.", [statement]);
  return nearest;
}

/** Greatest number of shots at one touch, dimensionless. Used up, the closest flight counts and its miss is told. */
const ROUNDS: number = 16;

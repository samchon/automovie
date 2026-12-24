import {
  AutoMovieGeometryCubicPieceOperations as Cubic,
  AutoMovieGeometryVector3 as Vector,
} from "@automovie/geometry";
import type {
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IFlightCase } from "./IFlightCase";
import type { IFlightTouch } from "./IFlightTouch";
import type { IFlown } from "./IFlown";
import type { ITangent } from "./ITangent";
import { STATE } from "./STATE";
import { findRoots } from "./findRoots";
import { holdRoot } from "./holdRoot";
import { prepareForcedWay } from "./prepareForcedWay";
import { readGap } from "./readGap";
import { solveShot } from "./solveShot";
import { walkFlight } from "./walkFlight";
import { writeRoot } from "./writeRoot";

/**
 * Find the slowest begin with which a body gets to a place after it bounced off a solid.
 *
 * With the nearest face of the solid taken as endless and smooth, the second `t` of the
 * touch follows from one cubic. For the heights `a` and `b` of both ends above the face,
 * the pull `g` towards it, the rebound `e` and the time `T` it is
 *
 * `e (a + g t² / 2) (T - t) - g t (T - t)² / 2 - b t = 0`.
 *
 * On its left side stands `e a T > 0` for `t = 0` and `-b T < 0` for `t = T`. So a pass
 * exists for every time. Friction, spin and the end of the face are then brought in by
 * flights, of which the end is measured.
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
): { readonly state: Float64Array; readonly several: boolean } | null {
  const { report, body, mass, ball, gravity, outside, solids, meets, distance, angle } = given;
  const statements: readonly number[] = [statement, target.statement];
  if (!(time > 0)) return null;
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
  const lever: IAutoMovieVector3 = Vector.subtract(
    vector(begin, 0),
    vector(root, 0),
  );
  const place: Float64Array = new Float64Array(3);
  Cubic.readStagedCurve(target.at, begins + time, "left", place);
  const [from, to]: [IAutoMovieVector3, IAutoMovieVector3] = [
    vector(begin, 0),
    Vector.add(vector(place, 0), lever),
  ];

  // The face that lies nearest to the middle of the way.
  const middle: Float64Array = root.slice();
  for (let axis: number = 0; axis < 3; ++axis)
    middle[axis] = (root[axis] +
    place[axis]) / 2;
  const { point, gap, normal: [x, y, z] }: IFlightTouch = readGap(
    given,
    holdRoot(middle, begins + time / 2),
    solid,
    begins + time / 2,
  );
  if (gap === Infinity) return null;
  const normal: IAutoMovieVector3 = { x, y, z };
  // The point that is read lies on the body, and the face below it by the gap.
  const face: IAutoMovieVector3 = Vector.addScaled(
    vector(point, 0),
    normal,
    -gap,
  );
  const between: IAutoMovieVector3 = Vector.add(vector(middle, 0), lever);
  /** How far the body reaches from its centre of mass towards the face. */
  const wide: number = ball ??
    Vector.dot(Vector.subtract(between, vector(point, 0)), normal);
  const launch = (
    [u, v, w]: ArrayLike<number> & Iterable<number>,
  ): Float64Array => {
    const state: Float64Array = begin.slice();
    state.set([u, v, w], 7);
    return state;
  };
  /** The begin that brings the centre of mass in some seconds to where it gets under its weight alone. */
  const arrive = (
    seconds: number,
    { x: u, y: v, z: w }: IAutoMovieVector3,
  ): Float64Array => {
    if (!outside) return launch([u, v, w]);
    const wanted: IAutoMovieVector3 = Vector.addScaled(
      Vector.addScaled(from, { x: u, y: v, z: w }, seconds),
      gravity,
      (seconds * seconds) / 2,
    );
    const own: Float64Array = new Float64Array(STATE);
    const found = solveShot(
      (values) => {
        const way = prepareForcedWay(
          body,
          mass,
          gravity,
          outside,
          launch(values),
          begins,
          begins + seconds,
          distance,
          angle,
        );
        if (!way) return null;
        way.read(begins + seconds, own);
        return Float64Array.of(own[0] - wanted.x, own[1] - wanted.y, own[2] - wanted.z).map(
          (one) => one / distance,
        );
      },
      Float64Array.of(u, v, w),
      new Float64Array(3).fill((TRIAL * distance) / seconds),
      { matrix: null },
    );
    if (found.type !== "met")
      report.tell("undecided", [...statements, found.miss * distance], `a miss of at most ${distance} metres`, `No begin was found that brings the body to solid ${solid} under the forces that act on it. The best one misses the touch by ${found.miss * distance} metres.`, "Name a solid that is nearer, or change the time.");
    return launch(found.values);
  };
  if (response === "sticks") {
    const way: IAutoMovieVector3 = Vector.subtract(
      Vector.addScaled(between, normal, -gap),
      from,
    );
    const weight: number = Vector.length(gravity);
    // The slowest begin that gets there, unless the place asks for more haste.
    const seconds: number = weight === 0
      ? time
      : Math.min(time, Math.sqrt((2 * Vector.length(way)) / weight));
    report.tell(
      "conflict",
      [...statements, solid],
      "a solid that lets it fly on",
      `The body sticks to solid ${solid}, so it does not get from there to the place of statement ${target.statement}. It is sent to the solid.`,
      "Give the pair a rebound, or leave out the place.",
      [target.statement],
    );
    if (!(seconds > 0)) return null;
    return {
      state: arrive(
        seconds,
        Vector.addScaled(Vector.scale(way, 1 / seconds), gravity, -seconds / 2),
      ),
      several: false,
    };
  }
  const { restitution } = response;
  const [above, below]: readonly number[] = [from, to].map(
    (one) => Vector.dot(Vector.subtract(one, face), normal) - wide,
  );
  const pull: number = -Vector.dot(gravity, normal);
  if (above < 0 || below < 0) {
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
  const level: IAutoMovieVector3 = Vector.addScaled(
    Vector.scale(Vector.subtract(to, from), 1 / time),
    gravity,
    -time / 2,
  );
  const guesses: readonly { readonly second: number; readonly speed: IAutoMovieVector3 }[] = findRoots([
    restitution * above * time, -restitution * above - (pull * time * time) / 2 - below, pull * time * (1 + restitution / 2), -(pull * (1 + restitution)) / 2,
  ], 0, time).filter((second) => second > 0 && second < time)
    .map((second) => ({ second, speed: Vector.addScaled(level, normal, -(above / second - (pull * second) / 2) - Vector.dot(level, normal)) }))
    .sort((a, b) => Vector.length(a.speed) - Vector.length(b.speed));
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
  let [miss, nearest]: [number, Float64Array | null] = [Infinity, null];
  for (const { speed: guess } of guesses) {
    const tangent: ITangent = { matrix: null };
    const found = solveShot(
      (values) => {
        const { move, stopped, touches }: IFlown = walkFlight(
          { ...given, report: report.open() },
          launch(values),
          begins,
          begins + time,
        );
        if (stopped || !touches.some((touch) => touch.solid === solid))
          return null;
        const own: Float64Array = new Float64Array(STATE);
        Cubic.readStagedCurve(move.place, begins + time, "left", own);
        return Float64Array.from(
          { length: 3 },
          (_, axis) => (own[axis] - place[axis]) / distance,
        );
      },
      Float64Array.of(guess.x, guess.y, guess.z),
      new Float64Array(3).fill((TRIAL * distance) / time),
      tangent,
    );
    if (found.type === "met") return { state: launch(found.values), several };
    if (found.miss * distance < miss)
      [miss, nearest] = [found.miss * distance, launch(found.values)];
  }
  if (nearest)
    report.tell("undecided", [...statements, miss], `a miss of at most ${distance} metres`, `No begin was found that brings the body over solid ${solid} to the place of statement ${target.statement}. The best one misses by ${miss} metres.`, "Name a solid that lies freely between both, or change the time.", [target.statement]);
  else
    report.tell("undecided", [...statements, solid], "a flight that goes on from the touch", `No begin was found with which the body meets solid ${solid} and flies on to the place of statement ${target.statement}. It is sent straight to its place.`, "Name a solid that lies freely between both, or change the time.", [statement]);
  return nearest && { state: nearest, several };
}

/** A trial step shifts the end by about this many times the error of one flight. */
const TRIAL: number = 100;

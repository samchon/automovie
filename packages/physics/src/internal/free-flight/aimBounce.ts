import {
  AutoMovieGeometryCubicPieceOperations as Cubic,
  AutoMovieGeometryVector3 as Vector,
} from "@automovie/geometry";
import type { IAutoMovieStagedCurve, IAutoMovieStagingResult, IAutoMovieVector3 } from "@automovie/interface";

import { refuseInfluence } from "../influence/refuseInfluence";
import type { IFlightCase } from "./IFlightCase";
import type { IFlightTouch } from "./IFlightTouch";
import type { IFlown } from "./IFlown";
import type { ITangent } from "./ITangent";
import { STATE } from "./STATE";
import { findRoots } from "./findRoots";
import { holdRoot } from "./holdRoot";
import { readGap } from "./readGap";
import { solveShot } from "./solveShot";
import { walkFlight } from "./walkFlight";
import { writeRoot } from "./writeRoot";

/** A trial step shifts the end by about this many times the error of one flight. */
const TRIAL: number = 100;

/**
 * Find the slowest begin with which a ball gets to a place after it bounced off a solid.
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
 * @param begin State about the centre of mass. Its speed is found.
 * @param target Place of the root.
 * @param time Seconds until it gets there.
 * @returns The state with its speed, and whether other begins do the same.
 */
export function aimBounce(
  producer: string,
  given: IFlightCase,
  begin: Float64Array,
  begins: number,
  { statement, solid }: { readonly statement: number; readonly solid: number },
  target: { readonly statement: number; readonly at: IAutoMovieStagedCurve },
  time: number,
): IAutoMovieStagingResult<{ readonly state: Float64Array; readonly several: boolean }> {
  const { body, ball, gravity, solids, distance } = given;
  const response = solids[solid]?.response;
  const statements: readonly number[] = [statement, target.statement];
  if (ball === null || !response || response === "sticks" || !solids[solid].keeps)
    return refuseInfluence(producer, "unsupported", [statement, solid], "a ball and a solid that it bounces off", `Statement ${statement} asks for a touch on the way to statement ${target.statement}, from which the body does not fly on by itself.`, "Give the body one sphere around its centre of mass, and the solid a rebound and a movement that nothing changes.");
  const { restitution } = response;
  const vector = (from: ArrayLike<number>, at: number): IAutoMovieVector3 => ({ x: from[at], y: from[at + 1], z: from[at + 2] });
  const root: Float64Array = writeRoot(body, begins, begin, 1);
  const lever: IAutoMovieVector3 = Vector.subtract(vector(begin, 0), vector(root, 0));
  const place: Float64Array = new Float64Array(3);
  Cubic.readStagedCurve(target.at, begins + time, "left", place);
  const [from, to]: [IAutoMovieVector3, IAutoMovieVector3] = [vector(begin, 0), Vector.add(vector(place, 0), lever)];

  // The face that lies nearest to the middle of the way.
  const middle: Float64Array = root.slice();
  for (let axis: number = 0; axis < 3; ++axis) middle[axis] = (root[axis] + place[axis]) / 2;
  const read = readGap(given, holdRoot(middle, begins + time / 2), solid, begins + time / 2);
  if (!read.success) return read;
  const { point, gap, normal: [x, y, z] }: IFlightTouch = read.value;
  const normal: IAutoMovieVector3 = { x, y, z };
  // The point that is read lies on the ball, and the face below it by the gap.
  const face: IAutoMovieVector3 = Vector.addScaled(vector(point, 0), normal, -gap);
  const [above, below]: readonly number[] = [from, to].map((one) => Vector.dot(Vector.subtract(one, face), normal) - ball);
  const pull: number = -Vector.dot(gravity, normal);
  if (above < 0 || below < 0)
    return refuseInfluence(producer, "conflict", [...statements, solid], "both ends on one side of the face", `The begin or the place of statement ${target.statement} lies behind the face of solid ${solid}, which the body shall meet on the way.`, "Put both on the same side, or name another solid.");
  const level: IAutoMovieVector3 = Vector.addScaled(Vector.scale(Vector.subtract(to, from), 1 / time), gravity, -time / 2);
  const guesses: readonly IAutoMovieVector3[] = findRoots([
    restitution * above * time, -restitution * above - (pull * time * time) / 2 - below, pull * time * (1 + restitution / 2), -(pull * (1 + restitution)) / 2,
  ], 0, time).filter((second) => second > 0 && second < time)
    .map((second) => Vector.addScaled(level, normal, -(above / second - (pull * second) / 2) - Vector.dot(level, normal)))
    .sort((a, b) => Vector.length(a) - Vector.length(b));

  let miss: number = Infinity;
  for (const guess of guesses) {
    const tangent: ITangent = { matrix: null };
    const launch = ([u, v, w]: ArrayLike<number> & Iterable<number>): Float64Array => {
      const state: Float64Array = begin.slice();
      state.set([u, v, w], 7);
      return state;
    };
    const found = solveShot((values) => {
      const flown: IAutoMovieStagingResult<IFlown> = walkFlight(producer, given, launch(values), begins, begins + time);
      if (!flown.success || flown.value.stopped || !flown.value.touches.some((touch) => touch.solid === solid)) return null;
      const own: Float64Array = new Float64Array(STATE);
      Cubic.readStagedCurve(flown.value.move.place, begins + time, "left", own);
      return Float64Array.from({ length: 3 }, (_, axis) => (own[axis] - place[axis]) / distance);
    }, Float64Array.of(guess.x, guess.y, guess.z), new Float64Array(3).fill((TRIAL * distance) / time), tangent);
    if (found.type === "met") return { success: true, value: { state: launch(found.values), several: guesses.length > 1 } };
    miss = Math.min(miss, found.miss * distance);
  }
  return guesses.length === 0
    ? refuseInfluence(producer, "conflict", [...statements, restitution], "a rebound that carries it on", `With a rebound of ${restitution} no bounce off solid ${solid} brings the body to the place of statement ${target.statement} in ${time} seconds.`, "Raise the rebound, or change the time.")
    : refuseInfluence(producer, "undecided", [...statements, miss], `a miss of at most ${distance} metres`, `No begin was found that brings the body over solid ${solid} to the place of statement ${target.statement}. The best one misses by ${miss} metres.`, "Name a solid that lies freely between both, or change the time.");
}

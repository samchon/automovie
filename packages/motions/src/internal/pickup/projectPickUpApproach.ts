import { AutoMovieCoreFilmTolerance, AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { HUMAN_CLEARANCE_ROUNDS } from "../pose-clearance/HUMAN_CLEARANCE_ROUNDS";

/**
 * Project a free approach key out of the worst displayed penetration.
 *
 * As in Drake a09e1934c7ef MinimumDistanceLowerBoundConstraint, evaluate
 * all relevant pairs at the same configuration. Use the existing arm
 * audit's maximum excess. The minimum-norm Newton step for one active
 * residual f is -f grad(f) / |grad(f)|². Measure each coordinate in film
 * refinement units so radians and metres do not share a numerical scale.
 */
export function projectPickUpApproach<T>(
  origin: IAutoMovieVector3,
  radius: number,
  swivel: number,
  coupled: boolean,
  score: (turn: number, roll: number, position: IAutoMovieVector3) => number,
  admit: (turn: number, roll: number, position: IAutoMovieVector3) => T | undefined,
  playback?: (turn: number, roll: number, position: IAutoMovieVector3) => number,
): T | undefined {
  const h: number = AutoMovieCoreFilmTolerance.REFINEMENT;
  const angle: number = AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE * Math.PI / 180;
  const cap: number = radius / h;
  let position: IAutoMovieVector3 = origin;
  let turn: number = swivel;
  let roll: number = 0;
  let active: typeof score = score;
  for (let round: number = 0; round < HUMAN_CLEARANCE_ROUNDS; ++round) {
    let excess: number = active(turn, roll, position);
    if (excess === 0) {
      const result: T | undefined = admit(turn, roll, position);
      if (result !== undefined || playback === undefined) return result;
      // TrajOpt 23335de0a682 JointVelTermInfo uses consecutive poses.
      // Add the offending interval only after the first feasible pose
      // fails playback. Keep the spatial constraints active as well.
      active = (bend: number, twist: number, at: IAutoMovieVector3): number =>
        Math.max(score(bend, twist, at), playback(bend, twist, at));
      excess = playback(turn, roll, position);
      if (excess === 0 || excess === Infinity) return undefined;
    }
    const { x, y, z } = position;
    const shift: IAutoMovieVector3 = {
      x: active(turn, roll, { x: x - h, y, z }) - active(turn, roll, { x: x + h, y, z }),
      y: active(turn, roll, { x, y: y - h, z }) - active(turn, roll, { x, y: y + h, z }),
      z: active(turn, roll, { x, y, z: z - h }) - active(turn, roll, { x, y, z: z + h }),
    };
    const bend: number = coupled
      ? active(turn - angle, roll, position) - active(turn + angle, roll, position) : 0;
    const twist: number = coupled
      ? active(turn, roll - angle, position) - active(turn, roll + angle, position) : 0;
    const length: number = Math.hypot(shift.x, shift.y, shift.z, bend, twist);
    if (!(length > 0 && length < Infinity)) return undefined;
    // Central differences span two units. Advance one additional unit
    // to cross the boundary, limiting each update to a forearm radius.
    const scale: number = Math.min(cap, 1 + 2 * excess / length) / length;
    position = AutoMovieCoreVector3.add(position, AutoMovieCoreVector3.scale(shift, scale * h));
    turn += bend * scale * angle;
    roll += twist * scale * angle;
  }
  return admit(turn, roll, position);
}

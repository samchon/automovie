import { AutoMovieEngineMath } from "@automovie/engine";

import { STAND_TOE_OUT } from "../../foot-support/STAND_TOE_OUT";
import { WALK_REACH_TWIST } from "../../locomotion/WALK_REACH_TWIST";
import { prepareWalkHeadingClosing } from "../prepareWalkHeadingClosing";

/**
 * A travelling turn advances over the final swings as in `walkSteps`: split
 * it into equal shares within the hip twist that a step can carry after
 * toe-out. Both closing prints face the arrival. At heel strike the pelvis
 * takes the turn share midway between the two feet that are bearing.
 */
export function prepareFacing(
  way: (along: number) => number,
  face: number | undefined,
  length: number,
  count: number,
  inPlace: boolean,
): (along: number, footfall: number) => number {
  if (face === undefined) return way;
  if (inPlace) return (): number => face;
  const approach: number = way(length);
  const turn: number = AutoMovieEngineMath.wrapDegrees(face - approach);
  const closing: number = prepareWalkHeadingClosing(
    WALK_REACH_TWIST - STAND_TOE_OUT,
  )(turn);
  const before: number = count - 1 - closing;
  return (along: number, footfall: number): number => {
    if (footfall >= count - 1) return face;
    const yaw: number = way(along);
    if (footfall <= before) return yaw;
    const from: number = AutoMovieEngineMath.wrapDegrees(yaw - approach);
    const share: number = (footfall - before) / closing;
    return approach + from + share * (turn - from);
  };
}

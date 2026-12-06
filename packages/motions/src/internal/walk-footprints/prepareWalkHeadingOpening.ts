import { AutoMovieEngineMath } from "@automovie/engine";
import type { AutoMovieHumanSide } from "@automovie/interface";

import { walkHeadingStep } from "./walkHeadingStep";

/**
 * How many opening footfalls a walk steps in place to turn about: when a
 * foot's first swing cannot face the way the walk sets off (turning at most
 * `step` of the turn), the feet alternate in place, each turning at most that
 * far, until both face within `twist` of the way, so the walk sets off from
 * feet the pelvis can face between.
 *
 * @param twist How far the pelvis turns from a foot it stands on, degrees
 * (`walkReach.TWIST`).
 * @returns The count, by the way the walk sets off, degrees, unwrapped about the
 * heading it starts from; the foot that steps first, the feet alternating; each
 * foot's facing before the walk, degrees; the heading the walk starts from,
 * degrees; and whether the walk opens with a step turn (`uncrossed`), whose
 * stance foot stands behind the way's start: its feet turn in place before it
 * sets off however far a swing could turn them, so the pelvis never sets off
 * from a foot behind it. The count is 0 when the first swing of each foot faces
 * the way and the walk is no step turn.
 */
export function prepareWalkHeadingOpening(
  twist: number,
): (
  heading: number,
  lead: AutoMovieHumanSide,
  start: Record<AutoMovieHumanSide, number>,
  yaw: number,
  stepped?: boolean,
) => number {
  return (heading, lead, start, yaw, stepped = false) => {
    const limit: number = walkHeadingStep(heading - yaw);
    let left: number = yaw + AutoMovieEngineMath.wrapDegrees(start.left - yaw);
    let right: number =
      yaw + AutoMovieEngineMath.wrapDegrees(start.right - yaw);
    if (
      !stepped &&
      Math.abs(heading - left) <= limit &&
      Math.abs(heading - right) <= limit
    )
      return 0;
    let side: AutoMovieHumanSide = lead;
    let count: number = 0;
    // A foot already within the twist of the way turns no more in place.
    while (
      Math.abs(heading - left) > twist ||
      Math.abs(heading - right) > twist
    ) {
      const off: number = heading - (side === "left" ? left : right);
      const turn: number = Math.sign(off) * Math.min(limit, Math.abs(off));
      if (side === "left") left += turn;
      else right += turn;
      count++;
      side = side === "left" ? "right" : "left";
    }
    return count;
  };
}

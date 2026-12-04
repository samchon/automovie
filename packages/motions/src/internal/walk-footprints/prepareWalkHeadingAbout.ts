import { AutoMovieEngineMath } from "@automovie/engine";
import type { AutoMovieHumanSide } from "@automovie/interface";

import { walkHeadingStep } from "./walkHeadingStep";

/**
 * The footfalls' facings with each foot turning at most `step` of the walk's
 * largest turn from its own last footprint, in order.
 *
 * @param kept How many footfalls at the end keep their asked facing (the
 * closing pair).
 * @returns The facings, degrees, by each footfall's facing as the way asks it,
 * degrees, unwrapped about the starting heading; the foot of the first footfall,
 * the feet alternating; each foot's facing before the walk, degrees; and the
 * heading the walk starts from, degrees.
 */
export function prepareWalkHeadingAbout(
  kept: number,
): (
  towards: readonly number[],
  lead: AutoMovieHumanSide,
  start: Record<AutoMovieHumanSide, number>,
  yaw: number,
) => number[] {
  return (towards, lead, start, yaw) => {
    const amplitude: number = Math.max(
      0,
      ...towards.map((toward: number): number => Math.abs(toward - yaw)),
    );
    const limit: number = walkHeadingStep(amplitude);
    const first: number =
      yaw +
      AutoMovieEngineMath.wrapDegrees(
        (lead === "left" ? start.left : start.right) - yaw,
      );
    const second: number =
      yaw +
      AutoMovieEngineMath.wrapDegrees(
        (lead === "left" ? start.right : start.left) - yaw,
      );
    const facings: number[] = [];
    for (let j: number = 0; j < towards.length; ++j) {
      const toward: number = towards[j]!;
      const last: number =
        j === 0 ? first : j === 1 ? second : facings[j - 2]!;
      facings.push(
        j >= towards.length - kept || Math.abs(toward - last) <= limit
          ? toward
          : last + Math.sign(toward - last) * limit,
      );
    }
    return facings;
  };
}

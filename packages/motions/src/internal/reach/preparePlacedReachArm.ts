import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

import { prepareReadPreparedWeight } from "../prepared-track-sampling/prepareReadPreparedWeight";

/** Keep the opposite arm clear while its lower tracks drive it. */
export function preparePlacedReachArm(
  context: Pick<IAutoMovieMotionHumanActionContext, "beneath">,
  side: AutoMovieHumanSide,
): (time: number) => readonly AutoMovieHumanSide[] {
  const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
  const placed: readonly AutoMovieHumanSide[] = [other];
  const free: readonly AutoMovieHumanSide[] = [];
  const active: ((time: number) => boolean)[] = [];
  for (const part of context.beneath ?? []) {
    for (const track of part.tracks) {
      if (
        (track.type === "limb" && track.limb === `${other}Arm`) ||
        (track.type === "joint" && track.driven !== false && !track.entered &&
          (track.bone === `${other}UpperArm` || track.bone === `${other}LowerArm` ||
            track.bone === `${other}Hand`))
      ) {
        const weight: (time: number) => number = prepareReadPreparedWeight(
          track,
        );
        active.push((time: number): boolean =>
          track.start <= time && time < track.end && weight(time) > 0,
        );
      }
    }
  }
  return (time: number): readonly AutoMovieHumanSide[] =>
    active.some((driven): boolean => driven(time)) ? placed : free;
}

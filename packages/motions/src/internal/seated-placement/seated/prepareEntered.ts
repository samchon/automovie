import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareEntered as seatedHandsThighsPrepareEntered } from "../seated-hands-thighs/prepareEntered";

/**
 * How far a palm lying on its thigh lies slid along it, metres
 * (`seatedHandsThighs.prepareEntered`): the rest a previous action left, as the
 * action that bears on it reads it.
 * Parameter body: The body.
 * Parameter pose: The resolved pose.
 * Returns: From the hand, the slide.
 */
export function prepareEntered(
  body: IAutoMovieMotionHumanBody,
  pose: IAutoMoviePose,
): (side: AutoMovieHumanSide) => number {
  const bones: IAutoMovieResolvedBones = preparePoseBones(body)(pose);
  const left: ReturnType<typeof seatedHandsThighsPrepareEntered> =
    seatedHandsThighsPrepareEntered(body, "left");
  const right: ReturnType<typeof seatedHandsThighsPrepareEntered> =
    seatedHandsThighsPrepareEntered(body, "right");
  return (side: AutoMovieHumanSide): number =>
    (side === "left" ? left : right)(bones);
}

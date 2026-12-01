import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

import { HUMAN_POSTURE_KNEE } from "./HUMAN_POSTURE_KNEE";
import { lowerHumanPostureToPlants } from "./lowerHumanPostureToPlants";
import { prepareHumanPostureShort } from "./prepareHumanPostureShort";

/*
 * Bind the actual unchanged body and minimum knee degrees for repeated
 * current-posture lowering (`lowerHumanPosture`). Every query still collects
 * its world plants, resolves current hips with its own optional synchronous FK
 * loan and runs the greatest-drop law. The fixed reach is prepared here, once,
 * through `prepareHumanPostureShort`; a no-plant query reads no FK supplier.
 * Body dimensions and knee must remain unchanged or be prepared again.
 * Parameter body: The performer's body.
 * Parameter knee: The least knee flexion, degrees.
 * Parameter step: The hip's largest vertical step a frame, metres, for the soft
 * band; absent, the reach is hard.
 * Returns: The lowering of a posture.
 */
export function prepareLowerHumanPosture(
  body: IAutoMovieMotionHumanBody,
  knee: number = HUMAN_POSTURE_KNEE,
  step?: number,
): (
  posture: IAutoMovieMotionHumanPosture,
  resolution?: IAutoMoviePoseResolution.ISource,
) => IAutoMovieMotionHumanPosture {
  const short: (hip: IAutoMovieVector3, ankle: IAutoMovieVector3) => number =
    prepareHumanPostureShort(body, knee, step);
  return (
    posture: IAutoMovieMotionHumanPosture,
    resolution?: IAutoMoviePoseResolution.ISource,
  ): IAutoMovieMotionHumanPosture =>
    lowerHumanPostureToPlants(body, posture, short, resolution);
}

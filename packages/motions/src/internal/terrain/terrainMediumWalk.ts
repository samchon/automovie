import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieMotionHumanTerrain } from "../../templates/locomotion/terrain/AutoMovieMotionHumanTerrain";
import { MEDIUM_WALK_CUTS } from "./MEDIUM_WALK_CUTS";
import { prepareMediumWalk } from "./prepareMediumWalk";

/**
 * Walk on a level route with the pace and posture adapted to its media.
 */
export function terrainMediumWalk(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanTerrain.IMediumWalk>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  const { to, via, medium }: AutoMovieMotionHumanTerrain.IMediumWalk = context.params;
  return prepareMediumWalk(
    context,
    {
      mode: "walk",
      path: [...(via ?? []), to],
      turn: "step",
      ...(medium === undefined ? {} : { medium }),
    },
    {
      interrupts: MEDIUM_WALK_CUTS,
      yields: ["head", "leftArm", "rightArm", "leftHand", "rightHand"],
    },
  );
}

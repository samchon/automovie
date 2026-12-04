import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type { IHumanPoseBones } from "../../../posture/internal/IHumanPoseBones";
import { prepareHumanColliderMinima } from "../../collider-placement/bounds/prepareHumanColliderMinima";
import { preparePoseBones } from "../../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../../posture/internal/prepareResolveHumanPosture";

/**
 * Prepare the reader of workout penetration below the floor.
 *
 * Reads return metres and use zero above the floor. Prepared FK and ROM
 * metadata are borrowed only for the current synchronous read.
 */
export function prepareWorkoutFloorClearance(
  body: IAutoMovieMotionHumanBody,
  requested: readonly AutoMovieHumanoidBone[],
): (
  posture: IAutoMovieMotionHumanPosture,
  projection?: IAutoMovieMotionHumanPosture.Projection,
) => number {
  const frames: IHumanPoseBones = preparePoseBones(body, requested);
  const minimum: ReturnType<typeof prepareHumanColliderMinima> =
    prepareHumanColliderMinima(body, [requested]);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  return (
    posture: IAutoMovieMotionHumanPosture,
  ): number => {
    const bones: IAutoMovieResolvedBones = frames(resolve(posture).pose);
    return -Math.min(0, minimum(bones)[0]!);
  };
}

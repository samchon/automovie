import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";

/** Prepare the hips' world position from the rest offset rotated by the posture's heading. */
export function prepareTrackApproachHips(
  body: IAutoMovieMotionHumanBody,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 {
  const rest: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.hips]!;
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 =>
    AutoMovieEngineVector3.add(
      posture.root,
      AutoMovieEngineQuaternion.rotateVector(
        humanPostureHeading(posture),
        rest,
      ),
    );
}

import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";
import { humanPostureHeading } from "../../../posture/internal/humanPostureHeading";
import { prepareHipJoints } from "../../../posture/internal/prepareHipJoints";

/*
 * The middle of a posture's hip joints.
 * Parameter body: The body.
 * Returns: A reader of the posture, giving the point in the posture's frame.
 */
export function prepareHumanMountedPathsHips(
  body: IAutoMovieMotionHumanBody,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 {
  const hips: ReturnType<typeof prepareHipJoints> = prepareHipJoints(body);
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 => {
    const joints: Record<AutoMovieHumanSide, IAutoMovieVector3> = hips(
      posture.root,
      humanPostureHeading(posture),
      posture.joints.hips,
    );
    return AutoMovieEngineVector3.prepareLerp(joints.left, joints.right)(0.5);
  };
}

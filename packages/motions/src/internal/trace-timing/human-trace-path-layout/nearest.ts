import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../../authoring/AutoMovieMotionHumanFrame";

/**
 * The angle in the frame's XZ plane, radians from +X toward +Z, of the
 * performer's root as the action is entered: where a `near` circle starts.
 */
export function nearest(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTarget,
): number {
  const frame: IAutoMovieRigidTransform =
    target.type === "world"
      ? target.transform
      : AutoMovieMotionHumanFrame.prepareAt(context, { target })(0);
  const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(frame.rotation),
    AutoMovieEngineVector3.subtract(context.entry.posture.root, frame.position),
  );
  return Math.atan2(local.z, local.x);
}

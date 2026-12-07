import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareHumanPostureLinkFrame } from "../reference-frames/prepareHumanPostureLinkFrame";
import { readHumanPostureRootFrame } from "../reference-frames/readHumanPostureRootFrame";

/**
 * How far a frame's axes have turned from where they were as the warp lands, on
 * the posture beneath: none for the world's, the root's, or the shoulder
 * girdle's on the effector's side.
 */
export function prepareHumanWarpEffectorTurn(
  context: IAutoMovieMotionHumanActionContext,
  frame: "world" | "root" | "shoulder",
  side: AutoMovieHumanSide,
  posture: (t: number) => IAutoMovieMotionHumanPosture,
  time: number,
): (t: number) => IAutoMovieQuaternion {
  if (frame === "world") {
    const still: IAutoMovieQuaternion = AutoMovieEngineQuaternion.identity();
    return (): IAutoMovieQuaternion => still;
  }
  const placed: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieRigidTransform =
    frame === "root"
      ? readHumanPostureRootFrame
      : prepareHumanPostureLinkFrame(
          context.body,
          side === "left" ? "leftShoulder" : "rightShoulder",
        );
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    placed(posture(time)).rotation,
  );
  return (t: number): IAutoMovieQuaternion =>
    AutoMovieEngineQuaternion.multiply(placed(posture(t)).rotation, inverse);
}

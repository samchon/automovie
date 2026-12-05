import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";

/**
 * The two ends of a stream swept side to side over a target (a hose's or an
 * extinguisher's sweep over a fire's base): the target in the performer's own
 * frame as the action enters, swung half the span each way about the vertical
 * through the performer, each a frame target for an aim stroke's `between`.
 */
export function sweepEnds(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionTarget,
  span: number,
): readonly [IAutoMovieMotionFrameTarget, IAutoMovieMotionFrameTarget] {
  const root: IAutoMovieMotionFrameTarget = { type: "root" };
  const aimed: IAutoMovieVector3 = AutoMovieMotionHumanFrame.prepareRelative(
    context,
    {
      target: AutoMovieMotionHumanFrame.of(context, { target }),
      in: root,
    },
  )(0).position;
  const about: ReturnType<typeof AutoMovieEngineQuaternion.prepareAxisAngle> =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  const end = (sign: number): IAutoMovieMotionFrameTarget => ({
    type: "offset",
    of: root,
    transform: {
      position: AutoMovieEngineQuaternion.rotateVector(
        about((sign * span) / 2),
        aimed,
      ),
      rotation: AutoMovieEngineQuaternion.identity(),
    },
  });
  return [end(1), end(-1)];
}

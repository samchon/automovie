import { AutoMovieEngineVector3, AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanActionContext, AutoMovieHumanSide, IAutoMovieVector3, IAutoMovieHumanLimbGoal, IAutoMovieMotionHumanHand, IAutoMovieQuaternion } from "@automovie/interface";
import { prepareAlignHumanHandSurface } from "../../hand-kinematics/prepareAlignHumanHandSurface";

import { prepareOffset as humanHandPrepareOffset } from "../../hand-placement/human-hand/prepareOffset";

/**
 * A palm laid on a site facing `normal`, its fingers toward `forward`, off it
 * by `lift`.
 */
export function preparePalm(
  body: IAutoMovieMotionHumanActionContext["body"],
  side: AutoMovieHumanSide,
  normal: IAutoMovieVector3,
  forward: IAutoMovieVector3,
): (point: IAutoMovieVector3, lift: number) => IAutoMovieHumanLimbGoal {
  const frame: IAutoMovieMotionHumanHand.IFrame = humanHandPrepareOffset(
    body,
    side,
    "palm",
  )();
  const rotation: IAutoMovieQuaternion = prepareAlignHumanHandSurface(frame)({
    normal: AutoMovieEngineVector3.scale(normal, -1),
    forward,
  });
  const palmOffset: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    rotation,
    frame.point,
  );
  return (point: IAutoMovieVector3, lift: number): IAutoMovieHumanLimbGoal => {
    const at: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      point,
      AutoMovieEngineVector3.scale(normal, lift),
    );
    const wrist: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      at,
      palmOffset,
    );
    return {
      point: wrist,
      rotation,
      contact: frame.point,
      bend: AutoMovieEngineVector3.add(wrist, { x: 0, y: -0.2, z: 0 }),
    };
  };
}

import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFramePoint } from "../../posture/internal/prepareHumanFramePoint";

/*
 * Where the elbow is read for a hand's lay: hanging under the shoulder, or out
 * to the side at the shoulder's height for an arm held level.
 */
export function prepareHumanTouchPathElbowOf(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  elbow: "natural" | "level",
): (
  posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
) => IAutoMovieVector3 {
  const outward: number = side === "left" ? 1 : -1;
  const local: IAutoMovieVector3 =
    elbow === "level"
      ? {
          x: outward * (body.measure.shoulderHalfWidth + body.measure.upperArm),
          y: body.measure.shoulderHeight,
          z: 0,
        }
      : {
          x: outward * body.measure.shoulderHalfWidth,
          y: body.measure.shoulderHeight - body.measure.upperArm,
          z: 0,
        };
  return (
    posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
  ): IAutoMovieVector3 =>
    prepareHumanFramePoint({ origin: posture.root, yaw: posture.yaw })(local);
}

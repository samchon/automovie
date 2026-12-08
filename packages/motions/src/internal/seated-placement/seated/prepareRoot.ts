import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../../body-kinematics/humanPostureHeading";
import type { IRest } from "./IRest";
import type { RootHeading } from "./RootHeading";
import { offset as seatedOffset } from "./offset";

/**
 * The root that puts the seat socket on a point under a heading and pitch.
 * Parameter body: The body.
 * Returns: From where the socket goes (world metres) and the heading (yaw,
 * pitch and roll, degrees), the root.
 */
export function prepareRoot(
  body: IRest,
): (
  at: IAutoMovieVector3,
  heading: Pick<IAutoMovieMotionHumanPosture, RootHeading>,
) => IAutoMovieVector3 {
  const socket: IAutoMovieVector3 = seatedOffset(body);
  return (
    at: IAutoMovieVector3,
    heading: Pick<IAutoMovieMotionHumanPosture, RootHeading>,
  ): IAutoMovieVector3 =>
    AutoMovieEngineVector3.subtract(
      at,
      AutoMovieEngineQuaternion.rotateVector(
        humanPostureHeading(heading),
        socket,
      ),
    );
}

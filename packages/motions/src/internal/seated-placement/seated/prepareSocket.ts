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
import { offset as seatedOffset } from "./offset";

/**
 * The world seat socket of a posture.
 * Parameter body: The body.
 * Returns: From the posture, the socket in world metres.
 */
export function prepareSocket(
  body: IRest,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 {
  const socket: IAutoMovieVector3 = seatedOffset(body);
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 =>
    AutoMovieEngineVector3.add(
      posture.root,
      AutoMovieEngineQuaternion.rotateVector(
        humanPostureHeading(posture),
        socket,
      ),
    );
}

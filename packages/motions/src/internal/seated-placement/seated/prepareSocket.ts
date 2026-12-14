import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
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
    AutoMovieCoreVector3.add(
      posture.root,
      AutoMovieCoreQuaternion.rotateVector(
        humanPostureHeading(posture),
        socket,
      ),
    );
}

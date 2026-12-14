import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { frameHumanSurface } from "./frameHumanSurface";
import { prepareHumanPostureSiteFrame } from "./prepareHumanPostureSiteFrame";
import { readHumanPostureRootFrame } from "./readHumanPostureRootFrame";
import { squareHumanFrameVector } from "./squareHumanFrameVector";

/**
 * Fists stacked one hand breadth apart under the chin, on the posture so far:
 * for the upper (right) fist the `chin` region, +Y its outward normal; for the
 * lower (left) fist the point one hand breadth straight below it, +Y down.
 * +Z is the body's heading made square to +Y.
 */
export function prepareHumanFrameChinOnFists(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieRigidTransform {
  const site: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieRigidTransform = prepareHumanPostureSiteFrame(
    context.body,
    "chin",
  );
  const down: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };
  const upper: boolean = side === "right";
  const breadth: number = context.body.measure.handBreadth;
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieRigidTransform => {
    const chin: IAutoMovieRigidTransform = site(posture);
    const heading: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
      readHumanPostureRootFrame(posture).rotation,
      { x: 0, y: 0, z: 1 },
    );
    const y: IAutoMovieVector3 = upper
      ? AutoMovieCoreVector3.normalize(
          AutoMovieCoreQuaternion.rotateVector(chin.rotation, {
            x: 0,
            y: 1,
            z: 0,
          }),
        )
      : down;
    const position: IAutoMovieVector3 = upper
      ? chin.position
      : AutoMovieCoreVector3.addScaled(chin.position, down, breadth);
    return frameHumanSurface(
      position,
      y,
      AutoMovieCoreVector3.normalize(squareHumanFrameVector(heading, y)),
    );
  };
}

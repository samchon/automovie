import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../../body-kinematics/humanPostureHeading";

/**
 * A foot's ankle at a site facing `yaw`. A closing pair is laid across the
 * floor stop, using the rest ankle midpoint as its local origin.
 */
export function prepareAnkleAt(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  restCenter: IAutoMovieVector3,
): (
  point: IAutoMovieVector3,
  yaw: number,
  centered: boolean,
) => IAutoMovieVector3 {
  const rest: IAutoMovieVector3 =
    context.body.rest[
      side === "left"
        ? AutoMovieCoreBoneIndex.leftFoot
        : AutoMovieCoreBoneIndex.rightFoot
    ]!;
  const offset: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    rest,
    restCenter,
  );
  return (point, yaw, centered) =>
    AutoMovieCoreVector3.add(
      point,
      AutoMovieCoreQuaternion.rotateVector(
        humanPostureHeading({ yaw, pitch: 0, roll: 0 }),
        centered ? offset : rest,
      ),
    );
}

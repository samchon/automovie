import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";
import { humanPostureHeading } from "../../../posture/internal/humanPostureHeading";

/*
 * Where a hand holding nothing hangs: beside the hip, a quarter metre out and
 * a tenth below the root, turned by the posture's heading.
 * Parameter side: The hand.
 * Returns: A reader of the posture, giving the hand's place, world metres.
 */
export function prepareHumanUnseatPoseHang(
  side: AutoMovieHumanSide,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 {
  const offset: IAutoMovieVector3 = {
    x: (side === "left" ? 1 : -1) * 0.25,
    y: -0.1,
    z: 0,
  };
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 =>
    AutoMovieEngineVector3.add(
      posture.root,
      AutoMovieEngineQuaternion.rotateVector(
        humanPostureHeading(posture),
        offset,
      ),
    );
}

import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";
import { humanPostureHeading } from "../../../posture/internal/humanPostureHeading";
import { prepareHumanUnseatPoseShoulder } from "./prepareHumanUnseatPoseShoulder";

/*
 * Where the falling side's hand meets the floor: out from the falling side's
 * shoulder by half the upper arm, below it on the floor.
 * Parameter side: The falling side.
 * Parameter body: The body.
 * Returns: A reader of the posture, giving world metres, on the floor.
 */
export function prepareHumanUnseatPoseBeside(
  side: AutoMovieHumanSide,
  body: IAutoMovieMotionHumanBody,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 {
  // Out from the falling side's shoulder, not the hip: the hand comes down past the trunk's side, clear of the thigh.
  const sign: number = side === "left" ? 1 : -1;
  const offset: IAutoMovieVector3 = {
    x: sign * 0.5 * body.measure.upperArm,
    y: 0,
    z: 0,
  };
  const shoulder = prepareHumanUnseatPoseShoulder(body, side);
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 => {
    const out: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      humanPostureHeading({ yaw: posture.yaw, pitch: 0, roll: 0 }),
      offset,
    );
    return {
      ...AutoMovieEngineVector3.add(shoulder(posture), out),
      y: body.measure.forearmRadius,
    };
  };
}

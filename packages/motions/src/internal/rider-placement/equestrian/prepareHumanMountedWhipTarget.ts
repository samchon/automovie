import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { humanPostureHeading } from "../../../posture/internal/humanPostureHeading";
import { prepareHipJoints } from "../../../posture/internal/prepareHipJoints";
import { HUMAN_MOUNTED_WHIP_TARGET } from "./HUMAN_MOUNTED_WHIP_TARGET";

/*
 * Where a stroke lands for a posture: `TARGET` thighs from the striking
 * side's hip joint, turned with the pelvis.
 * Parameter body: The body.
 * Parameter side: The striking hand.
 * Returns: A reader of the posture, giving the point in the posture's frame.
 */
export function prepareHumanMountedWhipTarget(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 {
  const sign: number = side === "left" ? 1 : -1;
  const offset: IAutoMovieVector3 = {
    x: sign * HUMAN_MOUNTED_WHIP_TARGET.x * body.measure.thigh,
    y: HUMAN_MOUNTED_WHIP_TARGET.y * body.measure.thigh,
    z: HUMAN_MOUNTED_WHIP_TARGET.z * body.measure.thigh,
  };
  const hips: ReturnType<typeof prepareHipJoints> = prepareHipJoints(body);
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 => {
    const turn: IAutoMovieQuaternion = humanPostureHeading(posture);
    const hip: IAutoMovieVector3 = hips(
      posture.root,
      turn,
      posture.joints.hips,
    )[side];
    return AutoMovieEngineVector3.add(
      hip,
      AutoMovieEngineQuaternion.rotateVector(turn, offset),
    );
  };
}

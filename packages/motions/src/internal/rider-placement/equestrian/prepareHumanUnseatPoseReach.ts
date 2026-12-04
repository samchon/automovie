import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { humanPostureHeading } from "../../../posture/internal/humanPostureHeading";
import { prepareHumanUnseatPoseHang } from "./prepareHumanUnseatPoseHang";
import { lay } from "./lay";

/*
 * A hand reaching for a point by a ratio: its arm goal moves from where the
 * hand hangs to the point.
 * Parameter side: The hand.
 * Returns: A reader of the posture, the point, world metres, and the ratio,
 * 0 hanging to 1 at the point, giving the posture with the arm's goal.
 */
export function prepareHumanUnseatPoseReach(
  side: AutoMovieHumanSide,
): (
  posture: IAutoMovieMotionHumanPosture,
  point: IAutoMovieVector3,
  ratio: number,
) => IAutoMovieMotionHumanPosture {
  const left: boolean = side === "left";
  const hang = prepareHumanUnseatPoseHang(side);
  const elbow: IAutoMovieVector3 = {
    x: (left ? 1 : -1) * 0.3,
    y: 0,
    z: -0.3,
  };
  return (
    posture: IAutoMovieMotionHumanPosture,
    point: IAutoMovieVector3,
    ratio: number,
  ): IAutoMovieMotionHumanPosture => {
    if (ratio <= 0) return posture;
    const turn: IAutoMovieQuaternion = humanPostureHeading(posture);
    const held: IAutoMovieHumanLimbGoal | undefined = left
      ? posture.limbs.leftArm
      : posture.limbs.rightArm;
    // From where the hand is held now, or where it hangs by the hip.
    const hanging: IAutoMovieVector3 = held?.point ?? hang(posture);
    // The new goal keeps only the held goal's elbow point, so the arm does not flip; its contact, turn and limits were the old hold's and do not carry to a new site.
    const goal: IAutoMovieHumanLimbGoal = {
      bend:
        held?.bend ??
        AutoMovieEngineVector3.add(
          hanging,
          AutoMovieEngineQuaternion.rotateVector(turn, elbow),
        ),
      point: AutoMovieEngineVector3.prepareLerp(hanging, point)(ratio),
      planted: ratio >= 1,
    };
    return {
      ...posture,
      limbs: lay(posture.limbs, left ? "leftArm" : "rightArm", goal),
    };
  };
}

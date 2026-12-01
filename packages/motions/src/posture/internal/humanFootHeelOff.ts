import type { IAutoMovieQuaternion, IAutoMovieVector3, IAutoMovieMotionHumanFoot } from "@automovie/interface";
import { AutoMovieEngineVector3, AutoMovieEngineQuaternion } from "@automovie/engine";
import { humanFootPitch } from "./humanFootPitch";

/*
 * Where the ankle goes, and how far the toes extend, when a planted foot
 * reaches a rotation other than the one asked for: the foot turns about its
 * contact, which stays where the goal put it, and the toes take back the
 * pitch the foot lost, so they stay on the floor. When the shank leans past
 * the ankle's dorsal range, this is the heel-off of the terminal stance
 * rocker (Perry and Burnfield): the heel rises about the ball and the toes
 * dorsiflex at the metatarsophalangeal joints.
 * Parameter asked: The rotation the goal asked for.
 * Parameter reached: The rotation the limb reached.
 * Parameter anchor: The contact's world point under the asked rotation.
 * Parameter contact: The contact in the foot's rest frame, relative to the ankle.
 * Returns: The ankle point and the toes' added flexion, degrees, positive
 * lifting them.
 */
export function humanFootHeelOff(
  asked: IAutoMovieQuaternion,
  reached: IAutoMovieQuaternion,
  anchor: IAutoMovieVector3,
  contact: IAutoMovieVector3,
): IAutoMovieMotionHumanFoot.IHeelOffResult {
  return {
    ankle: AutoMovieEngineVector3.subtract(
      anchor,
      AutoMovieEngineQuaternion.rotateVector(reached, contact),
    ),
    toes: Math.max(0, humanFootPitch(asked) - humanFootPitch(reached)),
  };
}

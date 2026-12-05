import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieVector3,
} from "@automovie/interface";
import { prepareStrikingArmStrain } from "./prepareStrikingArmStrain";
import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";

/** Prepare the grip frame and segment lengths used to rank poses of the holding hand. */
export function prepareStrikingHandStrain(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  frame: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
  shoulder: IAutoMovieVector3,
) => number {
  const grip: IAutoMovieVector3 = humanHandPrepareOffset(
    body,
    side,
    "grip",
  )().point;

  // The forearm's line in the hand's rest frame: the fingers point away
  // from the body's midline along the hand bone's x axis.
  const fingers: IAutoMovieVector3 = {
    x: side === "left" ? 1 : -1,
    y: 0,
    z: 0,
  };
  const forearm: number = body.measure.forearm;
  const upperArm: number = body.measure.upperArm;
  return prepareStrikingArmStrain({ grip, fingers, forearm, upperArm });
}

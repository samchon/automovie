import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanSupport,
} from "@automovie/interface";

/**
 * The bone whose origin a part is read at.
 */
export function originOf(
  part: IAutoMovieMotionHumanSupport.Part,
): AutoMovieHumanoidBone {
  switch (part) {
    case "leftFoot":
      return "leftToes";
    case "rightFoot":
      return "rightToes";
    case "leftHand":
      return "leftHand";
    case "rightHand":
      return "rightHand";
    case "leftKnee":
      return "leftLowerLeg";
    case "rightKnee":
      return "rightLowerLeg";
    case "back":
    case "front":
    case "seat":
      return "hips";
  }
}

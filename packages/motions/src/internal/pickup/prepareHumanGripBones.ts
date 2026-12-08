import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanGrip,
} from "@automovie/interface";

/**
 * A digit's bones, proximal to distal. The three are distinct and each is named
 * by the side and the digit (`humanoidDigitBones`: the digit's name with a
 * distinct suffix), so no bone is named by two digits: a list of distinct
 * digits' bones holds no bone twice, and a reader that gathers the bones of
 * distinct digits needs no dedupe.
 * Parameter side: The hand.
 * Returns: The reader of a digit's three bones.
 */
export function prepareHumanGripBones(
  side: AutoMovieHumanSide,
): (digit: IAutoMovieMotionHumanGrip.Digit) => AutoMovieHumanoidBone[] {
  return (digit: IAutoMovieMotionHumanGrip.Digit): AutoMovieHumanoidBone[] =>
    AutoMovieEngineKinematics.humanoidDigitBones(`${side}${digit}`);
}

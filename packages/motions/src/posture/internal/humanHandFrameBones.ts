import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
} from "@automovie/interface";

import { humanHandFrameRegion as region } from "./humanHandFrameRegion";
import {
  prepareHumanHandFrameBones as requiredBones,
} from "./prepareHumanHandFrameBones";

/** List the hand and any additional bone that carries a digit region. */
export function humanHandFrameBones(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  surface: IAutoMovieMotionHumanHand.Surface,
  digital: boolean,
): readonly AutoMovieHumanoidBone[] {
  const hand: AutoMovieHumanoidBone = `${side}Hand`;
  return digital
    ? requiredBones(hand, region(body, side, surface).bone)
    : [hand];
}

import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanHand,
  IAutoMovieVector3,
} from "@automovie/interface";

import type {
  HumanHandFrameBoneReaders as Bones,
} from "./HumanHandFrameBoneReaders";
import type {
  HumanHandFrameWorldBone as WorldBone,
} from "./HumanHandFrameWorldBone";
import {
  prepareHumanHandFrameWorldPoint as prepareWorldPoint,
} from "./prepareHumanHandFrameWorldPoint";

/*
 * A surface's offset on the hand, or its refusal, which the reads throw.
 */
function holdOffset(
  offset: () => IAutoMovieMotionHumanHand.IFrame,
): { local: IAutoMovieMotionHumanHand.IFrame } | { refused: unknown } {
  try {
    return { local: offset() };
  } catch (refused) {
    return { refused };
  }
}

/** Bind the local point of a surface carried by the hand bone. */
export function prepareHumanHandFramePoint(
  side: AutoMovieHumanSide,
  offset: () => IAutoMovieMotionHumanHand.IFrame,
): (bones: Bones) => IAutoMovieVector3 {
  const wrist: number = AutoMovieEngineBoneIndex[`${side}Hand`];
  const held = holdOffset(offset);
  if ("refused" in held)
    return (): IAutoMovieVector3 => {
      throw held.refused;
    };
  const point = prepareWorldPoint({ ...held.local.point });
  return (bones: Bones): IAutoMovieVector3 => {
    const hand: WorldBone = bones[wrist]!;
    return point(hand.worldPosition, hand.worldRotation);
  };
}

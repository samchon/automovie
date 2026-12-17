import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { IHumanMountRiderFree } from "./IHumanMountRiderFree";
import { prepareHumanMountRiderFreeHands } from "./prepareHumanMountRiderFreeHands";
import { prepareHumanMountRiderHeld } from "./prepareHumanMountRiderHeld";
import { BOTH_HANDS } from "./prepareHumanMountRiderTaking-operations/BOTH_HANDS";
import type { IHumanMountRiderTaking } from "./prepareHumanMountRiderTaking-operations/IHumanMountRiderTaking";

/**
 * Start both acquiring hands from the same unoccupied posture for one query.
 */
export function prepareHumanMountRiderTaking(
  body: IAutoMovieMotionHumanBody,
  elbowClearance: Partial<Record<AutoMovieHumanSide, number>> = {},
): (
  posture: IAutoMovieMotionHumanPosture,
  ratio: number,
) => IHumanMountRiderTaking {
  const left = prepareHumanMountRiderHeld(body, "left", elbowClearance.left);
  const right = prepareHumanMountRiderHeld(body, "right", elbowClearance.right);
  const free = prepareHumanMountRiderFreeHands(body, BOTH_HANDS);
  return (
    posture: IAutoMovieMotionHumanPosture,
    ratio: number,
  ): IHumanMountRiderTaking => {
    // An acquiring hand starts from its free wrist, read once for this query.
    const wrists: readonly (IHumanMountRiderFree | undefined)[] | undefined =
      ratio < 1 ? free(posture) : undefined;
    return {
      left: (grip, closed) =>
        left(
          posture,
          grip,
          ratio,
          closed,
          (): IHumanMountRiderFree => wrists![AutoMovieCoreBoneIndex.leftHand]!,
        ),
      right: (grip, closed) =>
        right(
          posture,
          grip,
          ratio,
          closed,
          (): IHumanMountRiderFree => wrists![AutoMovieCoreBoneIndex.rightHand]!,
        ),
    };
  };
}

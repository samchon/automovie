import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanMountRider,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import { prepareHumanMountRiderFreeHands } from "./prepareHumanMountRiderFreeHands";
import { prepareHumanMountRiderHeld } from "./prepareHumanMountRiderHeld";
import type { IHumanMountRiderFree } from "./IHumanMountRiderFree";

/**
 * Start both acquiring hands from the same unoccupied posture for one query.
 */
export function prepareHumanMountRiderTaking(
  body: IAutoMovieMotionHumanBody,
  elbowClearance: Partial<Record<AutoMovieHumanSide, number>> = {},
): (posture: IAutoMovieMotionHumanPosture, ratio: number) => IHumanMountRiderTaking {
  const left = prepareHumanMountRiderHeld(body, "left", elbowClearance.left);
  const right = prepareHumanMountRiderHeld(body, "right", elbowClearance.right);
  const free = prepareHumanMountRiderFreeHands(body, BOTH_HANDS);
  return (posture: IAutoMovieMotionHumanPosture, ratio: number): IHumanMountRiderTaking => {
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
          (): IHumanMountRiderFree => wrists![AutoMovieEngineBoneIndex.leftHand]!,
        ),
      right: (grip, closed) =>
        right(
          posture,
          grip,
          ratio,
          closed,
          (): IHumanMountRiderFree => wrists![AutoMovieEngineBoneIndex.rightHand]!,
        ),
    };
  };
}

/**
 * Acquire the selected hand using this query's relaxed origin and current
 * grip.
 */
type IHumanMountRiderTaking = Record<
  AutoMovieHumanSide,
  (
    grip: IAutoMovieMotionHumanMountRider.IHoldGrip,
    closed: IAutoMovieMotionHumanPosture["joints"],
  ) => IAutoMovieMotionHumanMountRider.IHoldResult
>;

/**
 * Both free wrists observed from one unoccupied upper-body fit.
 */
const BOTH_HANDS: readonly AutoMovieHumanoidBone[] = ["leftHand", "rightHand"];

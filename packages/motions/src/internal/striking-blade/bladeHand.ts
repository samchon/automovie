import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanSideRule,
  IAutoMovieMotionHumanSword,
} from "@automovie/interface";

/** The named blade hand, else the hand that holds the blade, else the dominant hand. */
export function bladeHand(
  wield: IAutoMovieMotionHumanSword.IWield,
): AutoMovieHumanSide | IAutoMovieMotionHumanSideRule {
  if (wield.hand !== undefined) return wield.hand;
  const dominant: IAutoMovieMotionHumanSideRule = { type: "dominant", limb: "hand" };
  return wield.blade === undefined
    ? dominant
    : { type: "holder", prop: wield.blade, otherwise: dominant };
}

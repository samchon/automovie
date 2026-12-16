import type {
  AutoMovieHumanSide,
  IAutoMovieMotionPickUpBinding,
  IAutoMovieMotionPickUpLiftOutput,
} from "@automovie/interface";

import { AutoMovieMotionHumanDominance } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanDominance";
import { resolvePickUpLift } from "./resolvePickUpLift";

/** A steadying hand can only close where the other hand holds the prop. */
export function admitPickUpLift(
  context: IAutoMovieMotionPickUpBinding["context"],
): IAutoMovieMotionPickUpLiftOutput["value"] {
  const side: AutoMovieHumanSide = AutoMovieMotionHumanDominance.hand(context, context.params.hand);
  const lift: ReturnType<typeof resolvePickUpLift> = resolvePickUpLift(context, side);
  return lift.success ? { ...lift, value: { ...lift.value, side } } : lift;
}

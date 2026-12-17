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
  params: IAutoMovieMotionPickUpBinding["context"]["params"] = context.params,
  onOffset?: () => void,
): IAutoMovieMotionPickUpLiftOutput["value"] {
  const side: AutoMovieHumanSide = AutoMovieMotionHumanDominance.hand(
    context,
    params.hand,
  );
  const lift: ReturnType<typeof resolvePickUpLift> = resolvePickUpLift(
    context,
    side,
    params,
    onOffset,
  );
  return lift.success ? { ...lift, value: { ...lift.value, side } } : lift;
}

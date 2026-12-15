import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
} from "@automovie/interface";

import { AutoMovieMotionHumanFoot } from "../../../primitives/human/authoring/foot/AutoMovieMotionHumanFoot";

/**
 * The trailing foot rocks over its planted ball as the heel rises into a
 * lunge. The support holds the ball fixed and follows the keyed ankle turn.
 *
 * @param context The standing entry.
 * @param side The foot.
 * @returns The support, borne over the whole act.
 */
export function standingExercisePivot(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanBase.ISupportContact<string> {
  return {
    ...AutoMovieMotionHumanFoot.entryContact<string>(context, side, "ball"),
    kind: "pivot",
  };
}

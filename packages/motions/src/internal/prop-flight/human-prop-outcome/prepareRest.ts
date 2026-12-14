import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieProjectileContinue,
  IAutoMovieProjectileState,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The point a body sticks at: its contact carried its embedding depth on
 * along its velocity; the contact itself for any other outcome.
 * The result is in world metres.
 */
export function prepareRest(
  state: IAutoMovieProjectileState,
  outcome: IAutoMovieProjectileContinue.IOutcome | undefined,
): IAutoMovieVector3 {
  if (outcome?.kind !== "stick") return state.position;
  const speed: number = AutoMovieCoreVector3.length(state.velocity);
  return speed > 0
    ? AutoMovieCoreVector3.add(
        state.position,
        AutoMovieCoreVector3.scale(state.velocity, outcome.depth / speed),
      )
    : state.position;
}

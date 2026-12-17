import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanRest,
  IAutoMovieResult,
} from "@automovie/interface";

import { rest as restPlacementRest } from "../../../internal/rest-placement/rest";

/** Rests the hands on the performer's own body. */
export namespace AutoMovieMotionHumanRest {
  /**
   * Bring the hands to their rest places and hold them there.
   *
   * Both hands arrive together at `placed` and stay until the next action. Hands
   * clasped behind the back first hang beside the thighs (`lowered`), and crossed
   * hands close round the arms they lie on (`wrapped`). Only the arms move, so it
   * plays over any support or a walk.
   *
   * @param context The occurrence, with each hand's place and the hold.
   * @returns The prepared rest.
   */
  export function rest(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRest.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return restPlacementRest(context);
  }
}

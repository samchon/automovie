import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanSelectiveSetDown,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareHumanSelectiveSetDown } from "../../../internal/selective-set-down/prepareHumanSelectiveSetDown";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";

/** Retain a small object in the palm while setting another down with the pinch. */
export namespace AutoMovieMotionHumanSelectiveSetDown {
  /**
   * Stage the named episode for its performer.
   *
   * The free hand pinches the retained item at `retainedGrip` and stows it in
   * the palm, pinches the selected one at `selectedGrip`, rests it on the mark
   * at the decisive `settled` and lets it go at `release`. The retained item
   * stays held for the next action.
   *
   * @param input The performer, hand, two items and receiving tabletop mark.
   * @returns The episode's chain.
   * @mechanics delegated
   */
  export function stage(
    input: IAutoMovieMotionHumanSelectiveSetDown.IStage,
  ): IAutoMovieResult<IStaged, IAutoMovieMotionError, null> {
    return {
      success: true,
      value: {
        chain: AutoMovieMotionHumanChain.subject(input.performer).play({
          name: `selectiveSetDown/${input.id}`,
          anchor: input.id,
          template: prepareHumanSelectiveSetDown,
          params: input,
        }),
      },
    };
  }

  /** The chain playing the episode. */
  export interface IStaged {
    /** The staged chain. */
    chain: AutoMovieMotionHumanChain;
  }
}

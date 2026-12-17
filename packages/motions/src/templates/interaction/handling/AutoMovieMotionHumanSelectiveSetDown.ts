import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanSelectiveSetDown,
  IAutoMovieResult,
} from "@automovie/interface";

import { selectiveSetDownStage } from "../../../internal/selective-set-down/selectiveSetDownStage";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";

/** Retain a small object in the palm while setting another down with the pinch. */
export namespace AutoMovieMotionHumanSelectiveSetDown {
  /**
   * Stage the named episode for its performer. The native motion carries its
   * own template with the chain and leaves the retained item held.
   *
   * @param input The performer, hand, two items and receiving tabletop mark.
   * @returns The episode's chain or a finding when the id or performer is empty.
   * @mechanics delegated
   */
  export function stage(
    input: IAutoMovieMotionHumanSelectiveSetDown.IStage,
  ): IAutoMovieResult<IStaged, IAutoMovieMotionError, null> {
    return selectiveSetDownStage(input);
  }

  /** The chain playing the episode. */
  export interface IStaged {
    /** The staged chain. */
    chain: AutoMovieMotionHumanChain;
  }
}

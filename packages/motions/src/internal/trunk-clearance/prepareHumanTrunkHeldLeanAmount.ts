import { AutoMovieEngineMotionStack } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanTrunk,
  IAutoMovieMotionInfluence,
} from "@automovie/interface";

/**
 * A goal's held weight at a second: 0 at its `start`, minimum-jerk to 1 at
 * `time`, 1 until `holdEnd` (`end` when absent), back to 0 at `end`.
 */
export function prepareHumanTrunkHeldLeanAmount(
  lean: IAutoMovieMotionHumanTrunk.IWithinLean,
): (t: number) => number {
  const influence: IAutoMovieMotionInfluence = {
    start: lean.start,
    end: lean.end,
    rise: lean.time - lean.start,
    fall: lean.end - (lean.holdEnd ?? lean.end),
    peak: 1,
  };
  return AutoMovieEngineMotionStack.prepareWeight(influence);
}

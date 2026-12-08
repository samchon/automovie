import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanLimits,
  IAutoMovieMotionHumanTrunk,
  IAutoMovieMotionInfluence,
} from "@automovie/interface";

import type { IHumanTrunkPoseSpinal } from "../trunk-pose/IHumanTrunkPoseSpinal";

/**
 * A stated lean's resolved inputs.
 */
export interface IAuthoredHumanTrunkLean {
  toward: IAutoMovieMotionHumanTrunk.IToward;
  angle: number;
  share: IAutoMovieMotionHumanTrunk.Share;
  shift: number;
  weights: IHumanTrunkPoseSpinal;
  influence: IAutoMovieMotionInfluence;

  /** Each ankle's flexion range, which bounds a tip about the ankles. */
  ankle: Readonly<
    Record<AutoMovieHumanSide, IAutoMovieMotionHumanLimits.IRange | undefined>
  >;
}

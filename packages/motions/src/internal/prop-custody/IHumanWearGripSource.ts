import type {
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionPropWear,
} from "@automovie/interface";

/** A placed action's wear of a prop. */
export interface IHumanWearGripSource {
  readonly type: "wear";

  /** The worn prop. */
  readonly subject: string;
  readonly segment: IAutoMovieMotionHumanSegment;
  readonly wear: IAutoMovieMotionPropWear;
}

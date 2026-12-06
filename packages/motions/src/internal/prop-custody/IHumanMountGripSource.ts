import type {
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionPropMount,
} from "@automovie/interface";

/** A placed action's mount of a prop on another prop's socket. */
export interface IHumanMountGripSource {
  readonly type: "mount";

  /** The mounted prop. */
  readonly subject: string;
  readonly segment: IAutoMovieMotionHumanSegment;
  readonly mount: IAutoMovieMotionPropMount;
}

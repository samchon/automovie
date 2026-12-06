import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

/** A placed action's carrying hand grip on a prop. */
export interface IHumanContactGripSource {
  readonly type: "contact";

  /** The gripped prop. */
  readonly subject: string;
  readonly segment: IAutoMovieMotionHumanSegment;

  /** The contact's index in its motion. */
  readonly index: number;
  readonly contact: IAutoMovieMotionHumanPreparedContact;
  readonly materialParticle: IAutoMovieMotionHumanPerformanceState.IGrip["materialParticle"];
  readonly side: IAutoMovieMotionHumanPerformanceState.IGrip["side"];
}

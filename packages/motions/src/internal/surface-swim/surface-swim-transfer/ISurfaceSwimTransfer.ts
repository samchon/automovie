import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/** The stroke's entry posture and the writer that settles a change of stroke. */
export interface ISurfaceSwimTransfer {
  entry: IAutoMovieMotionHumanPosture;
  connect(
    plan: IAutoMovieMotionHumanActionPlan,
  ): IAutoMovieMotionHumanActionPlan;
}

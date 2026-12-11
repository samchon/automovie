import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieResult,
} from "@automovie/interface";

/** A staged law whose occurrence may need an admitted scene action. */
export interface IStagedBladeLaw<P extends object>
  extends Omit<IAutoMovieMotionHumanActionLaw<P>, "plan"> {
  plan: (context: IAutoMovieMotionHumanActionContext<P>) =>
    | IAutoMovieMotionHumanActionPlan
    | IAutoMovieResult<IAutoMovieMotionHumanActionPlan, IAutoMovieMotionError, null>;
}

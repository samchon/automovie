import type {
  IAutoMovieCompilerUndecided,
  IAutoMovieResolveContactEvents,
} from "@automovie/interface";

/** Events resolved over a contact span together with any uncertified spans. */
export interface IResolveContactEventsCertified {
  /** Resolved contact stops in chronological order. */
  readonly events: IAutoMovieResolveContactEvents.IEvent[];

  /** Uncertified spans where advancement exhausted its cap or lacked a speed bound. */
  readonly undecided: readonly IAutoMovieCompilerUndecided[];
}

import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

/**
 * A context whose prop readers share one rigid parent read between two named
 * sites while a hang's support is prepared.
 */
export interface IHangParentRead {
  /** The context whose prop readers share the parent read. */
  context: IAutoMovieMotionHumanActionContext;

  /** Ends the sharing, so later reads go to the prop's own reader. */
  release(): void;
}

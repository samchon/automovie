import type { IAutoMoviePhysicalContactBinding } from "@automovie/interface";

/**
 * The steps from one cut to the next, over which the solver owns the same
 * segments under the same bindings.
 */
export interface ISpan {
  /**
   * The span's first step.
   */
  first: number;

  /**
   * The segments the solver owns, in code-unit order.
   */
  dynamicSegments: string[];

  /**
   * The grips bound over the span.
   */
  bindings: IAutoMoviePhysicalContactBinding[];
}

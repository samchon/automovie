import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";

/*
 * The carriers `selectHumanCustody` picks by the frame's usual grip and flight
 * precedence.
 */
export interface IHumanCustody {
  /*
   * The latest carrier that still holds the prop.
   */
  active: IAutoMovieMotionHumanPerformanceState.IGrip | undefined;

  /*
   * The other hand when it steadies the active carrier's grip.
   */
  steady: IAutoMovieMotionHumanPerformanceState.IGrip | undefined;

  /*
   * The last carrier to let go, whose final frame supplies unlaunched rest.
   */
  released: IAutoMovieMotionHumanPerformanceState.IGrip | undefined;

  /*
   * Film second of the last closure before the query, which overrides older
   * flights.
   */
  since: number;
}

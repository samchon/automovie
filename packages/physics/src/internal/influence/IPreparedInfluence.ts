import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { IInfluenceLaw } from "./IInfluenceLaw";

/** One influence on one body of a request. */
export interface IPreparedInfluence {
  /** Place of the body in the request. */
  readonly body: number;

  /** Place of the law in the request. */
  readonly source: number;

  /** Places of the bodies whose frames it reads. */
  readonly reads: readonly number[];

  /** Times in which it acts when another one takes its place in others, or `null` for all of its time. */
  readonly present: readonly IAutoMovieMotionInterval[] | null;

  /** What it does. */
  readonly law: IInfluenceLaw;
}

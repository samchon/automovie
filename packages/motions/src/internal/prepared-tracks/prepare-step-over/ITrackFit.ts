import type { IAutoMovieVector3 } from "@automovie/interface";

import { prepareFootRead } from "./prepareFootRead";

/** The fitted root and foot readers of a step over. */
export interface ITrackFit {
  times: readonly number[];
  root: (t: number) => IAutoMovieVector3;
  left: ReturnType<typeof prepareFootRead>;
  right: ReturnType<typeof prepareFootRead>;
}

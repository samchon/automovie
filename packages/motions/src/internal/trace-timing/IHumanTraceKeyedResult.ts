import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanTracePathSpan } from "./IHumanTracePathSpan";

/** Prepared key reads and the physical margin for the authored trace. */
export interface IHumanTraceKeyedResult {
  times: readonly number[];
  stops: readonly number[];
  surfaces: readonly IHumanTracePathSpan[];
  at: (time: number) => IAutoMovieVector3;
  room: number;
  stretch: number;
}

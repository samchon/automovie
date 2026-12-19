import type {
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import type { IPressSitesEntry } from "./IPressSitesEntry";

/** A press row's resolved stops, reported defaults and measured variations. */
export interface IPressSitesSchedule {
  entries: readonly IPressSitesEntry[];
  seconds: number;
  defaults: readonly IAutoMovieMotionHumanDefault.IUse[];
  variations: readonly IAutoMovieMotionHumanVariation.IUse[];
}

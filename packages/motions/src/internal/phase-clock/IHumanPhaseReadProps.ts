import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import type { IHumanPhaseAlias } from "./IHumanPhaseAlias";

/**
 * What the readers add to a clock: each alias with the instant it names, the
 * instants that emit no event, and the variation reads to report.
 */
export interface IHumanPhaseReadProps {
  /** The performed action the clock belongs to, when it belongs to one. */
  context?: IAutoMovieMotionHumanActionContext;
  aliases: readonly IHumanPhaseAlias[];
  silent: readonly string[];
  uses: readonly IAutoMovieMotionHumanVariation.IUse[];
}

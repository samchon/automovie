import type { IAutoMovieMotionHumanEntryState } from "@automovie/interface";

import type { IHumanMountOffFootMotion } from "./IHumanMountOffFootMotion";

/** A held entry foot and the exact socket declared on its support. */
export interface IHumanMountOffSupportsContactFoot extends IHumanMountOffFootMotion {
  readonly contact: IAutoMovieMotionHumanEntryState.ISupport;
}

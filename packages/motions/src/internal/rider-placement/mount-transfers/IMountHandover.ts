import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import type { IMountAdmission } from "./IMountAdmission";

/** One action can carry its most recent settled mount into final placement. */
export interface IMountHandover extends IAutoMovieMotionHumanActionContext.IHandover {
  mount?: IMountAdmission | undefined;
}

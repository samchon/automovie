import type { IAutoMovieMotionHumanPreparedInput } from "@automovie/interface";

import { prepareHumanHelmetApproach } from "../../apparel/overhead/prepareHumanHelmetApproach";
import type { prepareShareOpening } from "./prepareShareOpening";
import type { prepareShareProjection } from "./prepareShareProjection";

export interface IShareApproach extends ReturnType<typeof prepareHumanHelmetApproach> {
  input: IAutoMovieMotionHumanPreparedInput;
  /** The stationary entry shared by the two-handed reach's posture trials. */
  opening?: ReturnType<typeof prepareShareOpening>;
  /** The arm solvers of this stationary approach, independent of its trials. */
  projection?: ReturnType<typeof prepareShareProjection>;
}

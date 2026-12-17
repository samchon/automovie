import type { IAutoMovieIntent } from "@automovie/interface";

import type { IAlignedArmTrial } from "../arm-trajectory/solver/IAlignedArmTrial";

/** Owned by one schedule. Nested placements consume or invalidate the pending trial. */
export interface IAlignedArmSlot {
  pending?: { intent: IAutoMovieIntent; start: number; prefix: number; trial: IAlignedArmTrial };
}

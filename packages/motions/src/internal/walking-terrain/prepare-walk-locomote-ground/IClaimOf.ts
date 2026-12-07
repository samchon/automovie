import type { IWalkStepFootScheduled } from "../../walk-step-schedule/IWalkStepFootScheduled";
import type { IClaim } from "./IClaim";
import type { IReachAt } from "./IReachAt";

/**
 * A foot's claim on the pelvis at a second, from the prepared swings; none where
 * its stance claims.
 */
export type IClaimOf = (
  claims: readonly IClaim[],
  foot: IWalkStepFootScheduled,
  current: IReachAt,
) => number | undefined;

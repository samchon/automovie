import type { IHumanLassoDataSWINGEntryItem } from "./IHumanLassoDataSWINGEntryItem";

/**
 * The swinging wrist's circle overhead, metres, the hand turning mostly at the
 * wrist; the throw's reach-out time, seconds; the dally's radius round the
 * horn, metres, and seconds per turn (provisional stage readings).
 */
export const HUMAN_LASSO_DATA_SWING: Readonly<Record<IHumanLassoDataSWINGEntryItem, number>> = {
  radius: 0.15,
  throw: 0.25,
  wrap: 0.08,
  turn: 0.5,
};

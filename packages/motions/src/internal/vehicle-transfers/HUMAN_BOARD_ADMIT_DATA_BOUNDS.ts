import type { IHumanBoardAdmitDataBOUNDSEntryItem } from "./IHumanBoardAdmitDataBOUNDSEntryItem";

/**
 * Bounds of an admitted boarding, in the seat's moving frame (provisional): the
 * most the performer moves relative to the seat at the take-off, metres per
 * second; the farthest level way; the most it rises and drops.
 */
export const HUMAN_BOARD_ADMIT_DATA_BOUNDS: Readonly<Record<IHumanBoardAdmitDataBOUNDSEntryItem, number>> = {
  speed: 1.5,
  reach: 2.5,
  rise: 1.5,
  drop: 3,
};

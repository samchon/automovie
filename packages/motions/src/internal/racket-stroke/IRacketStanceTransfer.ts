import type { RacketStanceWindow } from "./RacketStanceWindow";

/** Two swing windows and a lateral pelvis displacement reader in world metres. */
export interface IRacketStanceTransfer {
  /**
   * The first and second foot's separate swing windows.
   */
  swings: readonly [RacketStanceWindow, RacketStanceWindow];

  /**
   * World metres along the local left axis from the entry pelvis, at a
   * second.
   */
  offset(t: number): number;
}

import type { IShowBakedHumanPose } from "./IShowBakedHumanPose";

/** A window bound to its performer and film clock. */
export interface IHumanPlaybackLayer {
  start: number;
  end: number;
  last: boolean;
  pose: IShowBakedHumanPose;
}

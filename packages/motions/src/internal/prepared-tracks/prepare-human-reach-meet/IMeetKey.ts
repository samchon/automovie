import type { IMeetPose } from "./IMeetPose";

/** A stop on the reach, resting beneath or at the site. */
export interface IMeetKey extends IMeetPose {
  time: number;
  resting: boolean;
}

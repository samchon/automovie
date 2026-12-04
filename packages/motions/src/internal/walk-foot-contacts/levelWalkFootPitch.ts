import type { IAutoMovieQuaternion } from "@automovie/interface";

import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";

/** Orient a foot over level ground using yaw and pitch in degrees. */
export function levelWalkFootPitch(yaw: number, pitch: number): IAutoMovieQuaternion {
  return humanPostureHeading({ yaw, pitch, roll: 0 });
}

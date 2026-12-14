import { AutoMovieCoreKinematics } from "@automovie/core";
import type { IAutoMovieHumanoidSurfaces } from "@automovie/interface";

import { prepareSupportTrajectoryHeel } from "../locomotion/prepareSupportTrajectoryHeel";

/**
 * A stepping foot: its heel socket, the socket's point and its level goal, and
 * the bones its shank is read on.
 */
export interface IFoot {
  socket: IAutoMovieHumanoidSurfaces.IFrame;
  heel: ReturnType<
    typeof AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint
  >;
  level: ReturnType<typeof prepareSupportTrajectoryHeel>;
  heelIndex: number;
  hipIndex: number;
  ankleIndex: number;
  toesIndex: number;
}

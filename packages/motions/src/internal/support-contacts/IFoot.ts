import { AutoMovieEngineKinematics } from "@automovie/engine";
import type { IAutoMovieHumanoidSurfaces } from "@automovie/interface";

import { prepareSupportTrajectoryHeel } from "../locomotion/prepareSupportTrajectoryHeel";

/**
 * A stepping foot: its heel socket, the socket's point and its level goal, and
 * the bones its shank is read on.
 */
export interface IFoot {
  socket: IAutoMovieHumanoidSurfaces.IFrame;
  heel: ReturnType<
    typeof AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint
  >;
  level: ReturnType<typeof prepareSupportTrajectoryHeel>;
  heelIndex: number;
  hipIndex: number;
  ankleIndex: number;
  toesIndex: number;
}

import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { prepareSupportTrajectoryHeel } from "../locomotion/prepareSupportTrajectoryHeel";
import type { IFoot } from "./IFoot";

/**
 * A stepping foot's fixed datums.
 */
export function footOf(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): IFoot {
  const left: boolean = side === "left";
  const socket: IAutoMovieHumanoidSurfaces.IFrame = left
    ? body.surfaces.sockets.heelLeft
    : body.surfaces.sockets.heelRight;
  return {
    socket,
    heel: AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
      socket,
    ),
    level: prepareSupportTrajectoryHeel(body, left ? "leftFoot" : "rightFoot"),
    heelIndex: AutoMovieEngineBoneIndex[socket.bone],
    toesIndex: AutoMovieEngineBoneIndex[left ? "leftToes" : "rightToes"],
    hipIndex: left
      ? AutoMovieEngineBoneIndex.leftUpperLeg
      : AutoMovieEngineBoneIndex.rightUpperLeg,
    ankleIndex: left
      ? AutoMovieEngineBoneIndex.leftFoot
      : AutoMovieEngineBoneIndex.rightFoot,
  };
}

import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreKinematics,
} from "@automovie/core";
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
    heel: AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
      socket,
    ),
    level: prepareSupportTrajectoryHeel(body, left ? "leftFoot" : "rightFoot"),
    heelIndex: AutoMovieCoreBoneIndex[socket.bone],
    toesIndex: AutoMovieCoreBoneIndex[left ? "leftToes" : "rightToes"],
    hipIndex: left
      ? AutoMovieCoreBoneIndex.leftUpperLeg
      : AutoMovieCoreBoneIndex.rightUpperLeg,
    ankleIndex: left
      ? AutoMovieCoreBoneIndex.leftFoot
      : AutoMovieCoreBoneIndex.rightFoot,
  };
}

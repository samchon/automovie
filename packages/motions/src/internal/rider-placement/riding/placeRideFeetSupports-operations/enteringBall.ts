import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanRide,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoseBones } from "../../../body-kinematics/preparePoseBones";

/**
 * The ball of a foot as the ride's entry displays it, world metres.
 */
export function enteringBall(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRide.IParams>,
  side: AutoMovieHumanSide,
): IAutoMovieVector3 {
  const socket: IAutoMovieHumanoidSurfaces.IFrame =
    context.body.surfaces.sockets[side === "left" ? "ballLeft" : "ballRight"];
  const bone: IAutoMovieResolvedBone = preparePoseBones(context.body, [socket.bone])(
    context.entry.pose,
  )[AutoMovieEngineBoneIndex[socket.bone]]!;
  return AutoMovieEngineVector3.add(
    bone.worldPosition,
    AutoMovieEngineQuaternion.rotateVector(bone.worldRotation, socket.point),
  );
}

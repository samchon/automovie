import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A sole socket's point relative to the ankle, in the foot's rest frame: on
 * the foot as given, on the toes carried by the toes' joint's rest offset from
 * the ankle (the canonical rig rests unrotated).
 */
export function footLocal(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  socket: IAutoMovieHumanoidSurfaces.IFrame,
): IAutoMovieVector3 {
  const foot: AutoMovieHumanoidBone =
    side === "left" ? "leftFoot" : "rightFoot";
  if (socket.bone === foot) return socket.point;
  const ankle: IAutoMovieVector3 | undefined =
    context.body.rest[AutoMovieEngineBoneIndex[foot]];
  const joint: IAutoMovieVector3 | undefined =
    context.body.rest[AutoMovieEngineBoneIndex[socket.bone]];
  if (ankle === undefined || joint === undefined) return socket.point;
  return AutoMovieEngineVector3.add(
    socket.point,
    AutoMovieEngineVector3.subtract(joint, ankle),
  );
}

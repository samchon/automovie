import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  AutoMovieHumanoidSocket,
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Rotate the socket's hand- or foot-local offset into world metres from its
 * T-pose rest frame.
 */
export function prepareStrikingSocketOffset(
  body: IAutoMovieMotionHumanBody,
  socket: AutoMovieHumanoidSocket,
): (rotation: IAutoMovieQuaternion) => IAutoMovieVector3 {
  const point: IAutoMovieVector3 = body.surfaces.sockets[socket].point;
  return (rotation: IAutoMovieQuaternion): IAutoMovieVector3 =>
    AutoMovieEngineQuaternion.rotateVector(rotation, point);
}

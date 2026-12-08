import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The mean of rigid frames: positions averaged, rotations summed on the first
 * one's hemisphere and normalised (adequate for frames within a quarter turn
 * of each other, as a stride's sway is).
 */
export function mean(
  frames: readonly IAutoMovieRigidTransform[],
): IAutoMovieRigidTransform {
  const first: IAutoMovieQuaternion = frames[0]!.rotation;
  let x: number = 0;
  let y: number = 0;
  let z: number = 0;
  let w: number = 0;
  let position: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  for (const frame of frames) {
    position = AutoMovieEngineVector3.add(position, frame.position);
    const q: IAutoMovieQuaternion = frame.rotation;
    const sign: number =
      q.x * first.x + q.y * first.y + q.z * first.z + q.w * first.w < 0
        ? -1
        : 1;
    x += sign * q.x;
    y += sign * q.y;
    z += sign * q.z;
    w += sign * q.w;
  }
  return {
    position: AutoMovieEngineVector3.scale(position, 1 / frames.length),
    rotation: AutoMovieEngineQuaternion.normalize({ x, y, z, w }),
  };
}

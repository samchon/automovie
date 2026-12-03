import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanContactWindowGround,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Snapshot the fixed frame that carries a ground contact. */
export function prepareHumanGroundFrame(
  support: IAutoMovieMotionHumanContactWindowGround,
): IAutoMovieRigidTransform {
  const frame: IAutoMovieRigidTransform | undefined = support.frame;
  return frame === undefined
    ? {
        position: { x: 0, y: support.height ?? 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      }
    : { position: { ...frame.position }, rotation: { ...frame.rotation } };
}

/** Signed normal distance from a fixed ground plane, in metres. */
export function prepareHumanGroundClearance(
  frame: IAutoMovieRigidTransform,
): (point: IAutoMovieVector3) => number {
  const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    frame.rotation, { x: 0, y: 1, z: 0 },
  );
  const { position }: IAutoMovieRigidTransform = frame;
  return (point: IAutoMovieVector3): number =>
    normal.x * (point.x - position.x) +
    normal.y * (point.y - position.y) +
    normal.z * (point.z - position.z);
}

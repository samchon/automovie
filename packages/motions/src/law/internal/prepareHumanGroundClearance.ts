import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Signed normal distance from a fixed ground plane, in metres. */
export function prepareHumanGroundClearance(
  frame: IAutoMovieRigidTransform,
): (point: IAutoMovieVector3) => number {
  const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    frame.rotation,
    { x: 0, y: 1, z: 0 },
  );
  const { position }: IAutoMovieRigidTransform = frame;
  return (point: IAutoMovieVector3): number =>
    normal.x * (point.x - position.x) +
    normal.y * (point.y - position.y) +
    normal.z * (point.z - position.z);
}

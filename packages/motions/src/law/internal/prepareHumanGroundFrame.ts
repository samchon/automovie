import type {
  IAutoMovieMotionHumanContactWindowGround,
  IAutoMovieRigidTransform,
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

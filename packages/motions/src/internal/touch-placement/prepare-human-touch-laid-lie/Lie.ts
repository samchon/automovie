import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * What an effector's two directions lie on: from the posture the heading and
 * the elbow are read on, the region's point, its outward unit normal and the
 * travel's unit tangent on it, world. `facing` is, with `upright`, the level
 * direction the effector faces against, the region's level normal when absent,
 * and, with `limb`, the touched limb's long axis, the travel when absent.
 * `from` is, with `reach`, the elbow's place, world, read from the body's
 * measures when absent. `lean` is, with `upright`, how far the vessel's axis
 * leans from the world's up toward the region, degrees, the facing turned with
 * it; upright when absent.
 */
export type Lie = (
  posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
  point: IAutoMovieVector3,
  normal: IAutoMovieVector3,
  travel: IAutoMovieVector3,
  facing?: IAutoMovieVector3,
  from?: IAutoMovieVector3,
  lean?: number,
) => [IAutoMovieVector3, IAutoMovieVector3];

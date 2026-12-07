import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The body carried at a second: its root's frame, the turn about world +Y
 * through it, and the shift after the turn.
 */
export interface IPrepareHumanWarpRootCarry {
  root: IAutoMovieRigidTransform;
  turn: IAutoMovieQuaternion;
  shift: IAutoMovieVector3;
}

import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Map one named tether endpoint from a rigid prop's frame into the world. */
export type HumanTetherPointReader = (
  frame: IAutoMovieRigidTransform,
) => IAutoMovieVector3;

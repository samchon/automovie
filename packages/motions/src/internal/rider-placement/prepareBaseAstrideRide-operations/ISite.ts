import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A local material site and its outward surface normal. */
export interface ISite {
  local: IAutoMovieRigidTransform;
  normal: IAutoMovieVector3;
}

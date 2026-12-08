import type {
  AutoMovieHumanSide,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/**
 * A chosen material anchor and the ankle it holds at the seed rotation.
 */
export interface IAnchor {
  side: AutoMovieHumanSide;
  frame: IAutoMovieRigidTransform;
  ankle: IAutoMovieRigidTransform;
}

import type {
  AutoMovieHumanoidBone,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * One paired witness on the cell that bears the foot.
 */
export interface IPrepareMountTreadAnchor {
  /**
   * The foot or toe bone owning the actor witness.
   */
  bone: AutoMovieHumanoidBone;

  /**
   * The actor witness in its owner's bone-local axes, metres.
   */
  point: IAutoMovieVector3;

  /**
   * The other witness on the named tread's top, tread-local metres.
   */
  material: IAutoMovieVector3;
}

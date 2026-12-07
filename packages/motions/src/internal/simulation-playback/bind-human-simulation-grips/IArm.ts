import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
} from "@automovie/interface";

/**
 * A gripping arm's bones.
 */
export interface IArm {
  /** The side. */
  side: AutoMovieHumanSide;

  /** The upper arm and the forearm. */
  chain: readonly [AutoMovieHumanoidBone, AutoMovieHumanoidBone];

  /** The hand. */
  hand: AutoMovieHumanoidBone;
}

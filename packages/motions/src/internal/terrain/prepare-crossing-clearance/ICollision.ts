import type { AutoMovieHumanoidBone } from "@automovie/interface";

/**
 * The deepest entry of a body segment into a fixture beyond its allowance.
 */
export interface ICollision {
  /**
   * The entering bone.
   */
  bone: AutoMovieHumanoidBone;

  /**
   * The fixture entered.
   */
  subject: string;

  /**
   * When, seconds since the action's start.
   */
  time: number;

  /**
   * The signed distance, metres; negative inside.
   */
  gap: number;

  /**
   * The depth beyond the allowance, metres.
   */
  excess: number;
}

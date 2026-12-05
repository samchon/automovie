import type { AutoMovieHumanoidBone } from "@automovie/interface";

/**
 * The seated end a climb settles into.
 */
export interface IHumanMountOnFrameFinal {
  /**
   * The seated trunk pitch, degrees.
   */
  pitch: number;

  /**
   * The seated joints, clinical degrees.
   */
  joints: Partial<
    Record<AutoMovieHumanoidBone, readonly [number, number, number]>
  >;
}

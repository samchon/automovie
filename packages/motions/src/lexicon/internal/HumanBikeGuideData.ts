import type { AutoMovieHumanoidBone } from "@automovie/interface";

export namespace HumanBikeGuideData {
  /*
   * Path samples per second of the bicycle's trajectory read at planning, Hz.
   */
  export const RATE: number = 60;

  /*
   * The bones whose colliders give the body's side toward the bicycle at the
   * guiding station: the pelvis and the thighs, which pass the frame and the
   * saddle as the athlete walks.
   */
  export const FLANK: readonly AutoMovieHumanoidBone[] = [
    "hips",
    "leftUpperLeg",
    "rightUpperLeg",
  ];

  /*
   * Seconds to move from the entered place to the guiding station: provisional.
   */
  export const ADJUST: number = 0.8;

  /*
   * Seconds the hands take to reach the grip and the saddle: they close as the
   * athlete arrives at the station.
   */
  export const REACH: number = ADJUST;
}

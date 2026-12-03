import type { AutoMovieHumanoidBone } from "@automovie/interface";

/*
 * Options for the shared finite-solid crossing check.
 */
export namespace crossingClearance {
  /*
   * Geometry and time bounds for a law that owns specialized clearance.
   */
  export interface IOptions {
    /*
     * The body segments that can enter the obstacle.
     */
    bones?: readonly AutoMovieHumanoidBone[];
    /*
     * Exact shape-change and crossing knots in local seconds.
     */
    marks?: readonly number[];
    /*
     * Sampling rate per second for interior clearance.
     */
    rate?: number;
    /*
     * Permitted non-bearing penetration in metres.
     */
    allowance?: number;
  }

  /*
   * Posed exterior of both feet, toes and shanks.
   */
  export const LOWER_LEGS: readonly AutoMovieHumanoidBone[] = [
    "leftLowerLeg",
    "leftFoot",
    "leftToes",
    "rightLowerLeg",
    "rightFoot",
    "rightToes",
  ];
}

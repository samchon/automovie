import type { AutoMovieHumanSide } from "@automovie/interface";

/*
 * The ride's hand reach.
 */
export namespace humanRideReach {
  /*
   * A hand's movement time as a share of the take, novice and elite
   * (provisional: no study of reaching for a vehicle's grips was located; the
   * novice's 0.39 s and the elite's 0.33 s at the 0.6 s take bracket a
   * seated reach of the arm's length, and the elite's is the shorter, as
   * movement time falls with practice).
   */
  export const REACH: readonly [novice: number, elite: number] = [0.65, 0.55];

  /*
   * How long the second hand waits after the first as a share of the take,
   * novice and elite (provisional: a novice's grips are taken one after the
   * other, a skilled rider's together, as skill turns sequential sub-movements
   * into one coordinated movement, Fitts and Posner 1967).
   */
  export const LAG: readonly [novice: number, elite: number] = [0.25, 0];

  /*
   * The hand that sets off first (provisional: no study of which grip a rider
   * takes first was located; a seated rider's right hand can rest across the
   * left, and the left hand's straight trajectory clears it where the right
   * hand's crosses the left thumb).
   */
  export const FIRST: AutoMovieHumanSide = "left";

  /*
   * Each hand's progress and the trunk's.
   */
  export interface IReach {
    /*
     * A hand's progress to its grip.
     * Parameter side: The hand.
     * Returns: The reader of 0 at its free place to 1 holding, from seconds
     * into the ride.
     */
    ratio(side: AutoMovieHumanSide): (t: number) => number;

    /*
     * The trunk's progress to the lean that brings the grips in reach: as far
     * as the reaching hand furthest behind has come.
     * Parameter t: Seconds into the ride.
     * Returns: 0 seated as entered to 1 fully leant.
     */
    lean(t: number): number;
  }
}

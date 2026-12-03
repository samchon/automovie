import type {
  IAutoMovieMotionHumanHoldInfant,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * The arm an infant lies along in the cradle and the feed (`holdInfant`): the
 * upper arm hangs forward of the trunk, flexed `FLEXION` from hanging, and the
 * forearm runs across the front, turned `ACROSS` forward, rising from the wrist
 * to the elbow by the hold's `RISE`. The elbow and the wrist lie the arm's own
 * segment lengths from the shoulder, so a hold laid on them lies within the
 * arm's reach.
 */
export namespace holdInfantCrook {
  /*
   * A hold that lays the infant along the forearm.
   */
  export type Lying = Exclude<IAutoMovieMotionHumanHoldInfant.Hold, "shoulder">;

  /*
   * Where the cradling arm's elbow and wrist lie, world metres.
   */
  export interface ICrook {
    /*
     * The elbow, under the infant's nape.
     */
    elbow: IAutoMovieVector3;

    /*
     * The wrist of the hand under the infant's seat.
     */
    wrist: IAutoMovieVector3;
  }

  /*
   * How far the cradling forearm rises from the wrist to the elbow, degrees, so
   * the infant's head lies above its seat: slightly in the cradle, half sitting
   * for a feed so the milk runs down (provisional, the slopes 0.15 and 0.5).
   */
  export const RISE: Readonly<Record<Lying, number>> = {
    cradle: (Math.atan(0.15) * 180) / Math.PI,
    feed: (Math.atan(0.5) * 180) / Math.PI,
  };
}

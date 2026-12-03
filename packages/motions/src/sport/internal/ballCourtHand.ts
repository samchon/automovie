import type { IAutoMovieVector3 } from "@automovie/interface";

/*
 * The court phrases and their hand targets.
 */
export namespace ballCourtHand {
  /*
   * The court phrases the ball court plans.
   */
  export type Kind =
    | "dribbleRelease"
    | "chestPass"
    | "bouncePass"
    | "setShot"
    | "handballThrow";

  /*
   * A hand's target in the performer's frame.
   */
  export interface ITarget {
    /*
     * The hand's place from the shoulders' midpoint, metres.
     */
    offset: IAutoMovieVector3;

    /*
     * The palm's facing, unnormalised.
     */
    facing: IAutoMovieVector3;
  }
}

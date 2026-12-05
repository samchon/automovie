import type { IAutoMovieVector3 } from "@automovie/interface";
import type { IPrecisionStrokeFormsAddress } from "./IPrecisionStrokeFormsAddress";

/**
 * What a feed is read from: the address's inputs with the stance given
 * instead of the ball.
 */
export interface IPrecisionStrokeFormsFeed extends Omit<IPrecisionStrokeFormsAddress, "ball"> {
  /**
   * The striker's stance, the floor point under its root, world metres.
   */
  at: IAutoMovieVector3;

  /**
   * The ball's centre height at impact, world metres: where its flight
   * brings it as the stroke meets it (a forehand's waist height, a tee's
   * ball on the ground).
   */
  height: number;
}

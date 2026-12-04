import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

/*
 * The arm's reach from the shoulder to the grip in the palm, metres: the
 * upper arm, the forearm and half the hand.
 * Parameter body: The body.
 * Returns: Metres.
 */
export function precisionStrokeFormsReach(body: IAutoMovieMotionHumanBody): number {
  return body.measure.upperArm + body.measure.forearm + body.measure.hand / 2;
}

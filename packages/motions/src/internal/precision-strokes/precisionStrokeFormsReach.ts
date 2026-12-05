import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

/**
 * The arm's reach from the shoulder to the grip in the palm.
 *
 * It is the upper arm, the forearm and half the hand.
 *
 * @param body The body.
 * @returns Metres.
 */
export function precisionStrokeFormsReach(body: IAutoMovieMotionHumanBody): number {
  return body.measure.upperArm + body.measure.forearm + body.measure.hand / 2;
}

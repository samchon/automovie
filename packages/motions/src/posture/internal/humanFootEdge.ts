import type { IAutoMovieMotionHumanBody, AutoMovieHumanSide, IAutoMovieVector3 } from "@automovie/interface";
import { humanFootOffset } from "./humanFootOffset";

/*
 * A forefoot edge in the foot's rest frame from the ankle: the ball's sole
 * point carried across the foot by half its breadth across the metatarsal
 * heads (`IAutoMovieBodyMeasure.footBreadth`), toward its +X border or its -X
 * one. A foot rolled past the ankle's range bears on that edge, so a contact
 * window declares it as the point held
 * (`IAutoMovieMotionHumanContactWindow.socket`) and the foot pivots about
 * it.
 * Parameter body: The body.
 * Parameter side: The foot.
 * Parameter border: +1 for the +X border, -1 for the -X one.
 * Parameter half: How far the edge lies from the sole's midline, metres; half the
 * foot's breadth when absent.
 * Returns: The edge, metres in the foot's rest frame from the ankle.
 */
export function humanFootEdge(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  border: number,
  half: number = body.measure.footBreadth / 2,
): IAutoMovieVector3 {
  // The edge runs along the forefoot from the ball to the toe; a foot
  // rolled about its long axis bears on whichever of its two ends lies
  // lower in the foot's frame, the other standing no lower.
  const ball: IAutoMovieVector3 = humanFootOffset(body, side, "ball", 0);
  const toe: IAutoMovieVector3 = humanFootOffset(body, side, "toe", 0);
  const low: IAutoMovieVector3 = toe.y < ball.y ? toe : ball;
  return { ...low, x: low.x + Math.sign(border) * half };
}

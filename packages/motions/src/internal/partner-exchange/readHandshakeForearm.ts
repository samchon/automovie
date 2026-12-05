import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieEngineVector3 } from "@automovie/engine";
import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";

/**
 * A forearm's length from the elbow to the palm socket with the wrist
 * straight: the socket's place in the hand's rest frame, whose fingers lie
 * along the forearm (the x axis, away from the midline), measured from the
 * elbow one forearm behind the wrist. The socket sits off the forearm's line
 * by the palm's depth, so this is shorter than the forearm plus the socket's
 * distance from the wrist.
 * Parameter body: The body.
 * Parameter side: The arm.
 * Returns: Metres.
 */
export function readHandshakeForearm(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): number {
  const socket: IAutoMovieVector3 = humanHandPrepareOffset(
    body,
    side,
    "palm",
  )().point;
  return AutoMovieEngineVector3.length({
    ...socket,
    x: socket.x + (side === "left" ? 1 : -1) * body.measure.forearm,
  });
}

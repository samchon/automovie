import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";
import { prepareHumanUnseatPoseShoulder } from "./prepareHumanUnseatPoseShoulder";

/**
 * The first of a span's samples at which a hand's target comes within the
 * arm's reach of its shoulder.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Parameter start: The span's start, local seconds.
 * Parameter end: The span's end, local seconds.
 * Parameter posture: The posture at a local second.
 * Parameter target: The hand's target at a local second, world metres.
 * Returns: The first reachable second, or undefined when none is.
 */
export function humanUnseatPoseReachable(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  start: number,
  end: number,
  posture: (t: number) => IAutoMovieMotionHumanPosture,
  target: (t: number) => IAutoMovieVector3,
): number | undefined {
  const m = body.measure;
  const arm: number = m.upperArm + m.forearm + 0.5 * m.hand;
  const shoulder = prepareHumanUnseatPoseShoulder(body, side);
  for (let k: number = 0; k <= 16; ++k) {
    const t: number = start + ((end - start) * k) / 16;
    if (
      AutoMovieEngineVector3.distance(shoulder(posture(t)), target(t)) <= arm
    )
      return t;
  }
  return undefined;
}

import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieResolveMutualGoal,
  IAutoMovieVector3,
} from "@automovie/interface";
import { HANDSHAKE_AMPLITUDE } from "./HANDSHAKE_AMPLITUDE";
import { HANDSHAKE_OFFER_ELBOW } from "./HANDSHAKE_OFFER_ELBOW";
import { readHandshakeForearm } from "./readHandshakeForearm";

/**
 * One partner's acting arm for the mutual goal: the shoulder, the comfortable
 * reach to the palm at the handshake's elbow flexion, and the straight arm's
 * reach less the pump's amplitude.
 * Parameter body: The body.
 * Parameter side: The arm.
 * Returns: For the shoulder joint, world metres, the side.
 */
export function prepareHandshakeArm(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (shoulder: IAutoMovieVector3) => IAutoMovieResolveMutualGoal.ISide {
  const upper: number = body.measure.upperArm;
  const lower: number = readHandshakeForearm(body, side);
  const flexion: number = (HANDSHAKE_OFFER_ELBOW * Math.PI) / 180;
  const reach: number = Math.sqrt(
    upper * upper + lower * lower + 2 * upper * lower * Math.cos(flexion),
  );
  const limit: number = upper + lower - HANDSHAKE_AMPLITUDE;
  return (shoulder: IAutoMovieVector3): IAutoMovieResolveMutualGoal.ISide => ({
    shoulder,
    reach,
    limit,
  });
}

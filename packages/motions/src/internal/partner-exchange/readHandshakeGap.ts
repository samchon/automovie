import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHandshake,
} from "@automovie/interface";
import type { IHandshakeOfferShape } from "./IHandshakeOfferShape";
import { HANDSHAKE_AMPLITUDE } from "./HANDSHAKE_AMPLITUDE";
import { HANDSHAKE_OFFER_ELBOW } from "./HANDSHAKE_OFFER_ELBOW";
import { HANDSHAKE_OFFER_SHOULDER } from "./HANDSHAKE_OFFER_SHOULDER";
import { handshakeStance } from "./handshakeStance";
import { readHandshakeForearm } from "./readHandshakeForearm";
import { readHandshakeOfferShape } from "./readHandshakeOfferShape";

/**
 * The horizontal sternum-to-sternum gap at which two partners facing each
 * other shake hands, the gap an approach stops at.
 *
 * Each offering arm reaches forward `u sin(HANDSHAKE_OFFER_SHOULDER) + l
 * cos(slope)` from its shoulder, the forearm `l` carrying the palm socket as
 * `readHandshakeForearm` does and sloping `90 - SHOULDER - ELBOW` degrees
 * below level, further down by `readHandshakeOfferShape` under the higher elbow
 * and less under the lower, the higher upper arm lowered as that shape says;
 * the two reaches sum to the shoulders' horizontal distance, across which the
 * shaking shoulders sit each to its own side, and each sternum leads its
 * shoulder as the standing body places them (stance). Partners whose
 * floor points stand this gap plus both sternum offsets apart therefore meet
 * palm to palm at the fitted meeting point, both upper arms
 * in the offering shape.
 * Parameter a: One partner.
 * Parameter b: The other.
 * Parameter side: The shaking hand of both; `right` when absent.
 * Returns: Metres.
 */
export function readHandshakeGap(
  a: IAutoMovieMotionHumanBody,
  b: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide = "right",
): number {
  const sa: IAutoMovieMotionHumanHandshake.IStance = handshakeStance(a, side);
  const sb: IAutoMovieMotionHumanHandshake.IStance = handshakeStance(b, side);
  const s: number = (HANDSHAKE_OFFER_SHOULDER * Math.PI) / 180;
  function elbow(
    body: IAutoMovieMotionHumanBody,
    stood: IAutoMovieMotionHumanHandshake.IStance,
  ): number {
    return stood.height - body.measure.upperArm * Math.cos(s);
  }
  const drop: number = elbow(a, sa) - elbow(b, sb);
  const [higher, lower]: [
    IAutoMovieMotionHumanBody,
    IAutoMovieMotionHumanBody,
  ] = drop >= 0 ? [a, b] : [b, a];
  const shaped: IHandshakeOfferShape = readHandshakeOfferShape(
    higher.measure.upperArm,
    readHandshakeForearm(higher, side),
    readHandshakeForearm(lower, side),
    Math.abs(drop),
    HANDSHAKE_AMPLITUDE,
  );
  function ahead(
    body: IAutoMovieMotionHumanBody,
    lowered: number,
    down: number,
  ): number {
    return (
      body.measure.upperArm *
        Math.sin(((HANDSHAKE_OFFER_SHOULDER - lowered) * Math.PI) / 180) +
      readHandshakeForearm(body, side) *
        Math.cos(
          ((90 - HANDSHAKE_OFFER_SHOULDER - HANDSHAKE_OFFER_ELBOW + down) *
            Math.PI) /
            180,
        )
    );
  }
  const shoulders: number =
    ahead(higher, shaped.lowered, shaped.turn) +
    ahead(lower, 0, -shaped.turn);
  const across: number = sa.across + sb.across;
  return (
    Math.sqrt(Math.max(0, shoulders * shoulders - across * across)) -
    (sa.sternum - sa.shoulder) -
    (sb.sternum - sb.shoulder)
  );
}

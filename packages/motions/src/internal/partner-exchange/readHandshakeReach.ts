import { HANDSHAKE_OFFER_EXTENDED } from "./HANDSHAKE_OFFER_EXTENDED";

/**
 * How far a palm lies from its shoulder with the elbow flexed
 * EXTENDED, the farthest the pump may take it.
 * Parameter upper: The upper arm, metres.
 * Parameter lower: The forearm to the palm, metres.
 * Returns: Metres.
 */
export function readHandshakeReach(upper: number, lower: number): number {
  return Math.sqrt(
    upper * upper +
      lower * lower +
      2 * upper * lower * Math.cos((HANDSHAKE_OFFER_EXTENDED * Math.PI) / 180),
  );
}

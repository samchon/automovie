import type { IHumanPoloHandHand } from "./IHumanPoloHandHand";

/**
 * The deviation that puts the working point a distance from the shoulder, the
 * wrist on the arm's line at its own distance (`planar`).
 * Parameter hand: The held tool in the hand's frame.
 * Parameter wrist: The wrist's distance from the shoulder, metres.
 * Parameter distance: The working point's distance asked, metres.
 * Returns: The deviation, radians, positive ulnar; null when no deviation
 * gives that distance.
 */
export function humanPoloHandDeviation(
  hand: IHumanPoloHandHand,
  wrist: number,
  distance: number,
): number | null {
  const cosine: number =
    (distance * distance -
      wrist * wrist -
      hand.along * hand.along -
      hand.out * hand.out) /
    (2 * wrist * Math.hypot(hand.along, hand.out));
  return Math.abs(cosine) <= 1
    ? Math.acos(cosine) - Math.atan2(hand.out, hand.along)
    : null;
}

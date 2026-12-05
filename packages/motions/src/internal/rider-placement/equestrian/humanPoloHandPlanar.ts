import type { IHumanPoloHandHand } from "./IHumanPoloHandHand";
import type { IHumanPoloHandPlanar } from "./IHumanPoloHandPlanar";

/**
 * Where the working point lies against the arm's line, the wrist a distance
 * from the shoulder on it, the hand's fingers in the plane turned from the
 * line by a deviation and the tool behind them.
 * Parameter hand: The held tool in the hand's frame.
 * Parameter wrist: The wrist's distance from the shoulder along the line, metres.
 * Parameter deviation: The wrist's deviation, radians, positive ulnar.
 * Returns: The working point's coordinates in the plane.
 */
export function humanPoloHandPlanar(
  hand: IHumanPoloHandHand,
  wrist: number,
  deviation: number,
): IHumanPoloHandPlanar {
  return {
    outward:
      wrist +
      hand.along * Math.cos(deviation) -
      hand.out * Math.sin(deviation),
    sideways:
      -hand.along * Math.sin(deviation) - hand.out * Math.cos(deviation),
  };
}

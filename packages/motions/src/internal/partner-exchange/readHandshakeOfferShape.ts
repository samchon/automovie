import { AutoMovieEngineMath } from "@automovie/engine";
import type { IHandshakeOfferShape } from "./IHandshakeOfferShape";
import { HANDSHAKE_OFFER_ELBOW } from "./HANDSHAKE_OFFER_ELBOW";
import { HANDSHAKE_OFFER_RESOLUTION } from "./HANDSHAKE_OFFER_RESOLUTION";
import { HANDSHAKE_OFFER_SHOULDER } from "./HANDSHAKE_OFFER_SHOULDER";
import { readHandshakeReach } from "./readHandshakeReach";

/**
 * The shape two offering arms take over a difference in elbow height, in the
 * vertical plane through the two shoulders.
 *
 * Both forearms turn by the same angle, the higher one down and the lower one
 * up, so the palms meet. When that turn would take the higher palm, at the
 * bottom of the pump, beyond reach, the higher upper arm lowers toward
 * hanging by the least angle that keeps it within, which lowers the elbow and
 * so shortens the turn too.
 * Parameter upper: The upper arm above the higher elbow, metres.
 * Parameter higher: The forearm (to the palm) below the higher elbow, metres.
 * Parameter lower: The other forearm, metres.
 * Parameter drop: How far the higher elbow stands above the lower with both upper
 * arms offering, metres; not negative.
 * Parameter pump: The pump's amplitude, metres.
 * Returns: The shape.
 */
export function readHandshakeOfferShape(
  upper: number,
  higher: number,
  lower: number,
  drop: number,
  pump: number,
): IHandshakeOfferShape {
  function radians(degrees: number): number {
    return (degrees * Math.PI) / 180;
  }
  const slope: number = radians(90 - HANDSHAKE_OFFER_SHOULDER - HANDSHAKE_OFFER_ELBOW);
  const offered: number = radians(HANDSHAKE_OFFER_SHOULDER);
  const limit: number = readHandshakeReach(upper, higher);

  // The shared turn with the higher upper arm lowered by `lowered`.
  function turn(lowered: number): number {
    const left: number =
      drop - upper * (Math.cos(offered - lowered) - Math.cos(offered));
    function excess(turned: number): number {
      return (
        higher * Math.sin(slope + turned) -
        lower * Math.sin(slope - turned) -
        left
      );
    }
    if (excess(0) >= 0) return 0;
    const steepest: number = Math.PI / 2 - slope;
    return AutoMovieEngineMath.bracketedBisection(
      (turned: number): boolean => excess(turned) < 0,
      0,
      steepest,
      radians(HANDSHAKE_OFFER_RESOLUTION),
    );
  }
  // Whether the higher palm stays within reach at the bottom of the pump.
  function fits(lowered: number): boolean {
    const turned: number = turn(lowered);
    return (
      Math.hypot(
        upper * Math.sin(offered - lowered) +
          higher * Math.cos(slope + turned),
        upper * Math.cos(offered - lowered) +
          higher * Math.sin(slope + turned) +
          pump,
      ) <= limit
    );
  }
  const lowered: number = fits(0)
    ? 0
    : !fits(offered)
      ? offered
      : AutoMovieEngineMath.bracketedBisection(
          (angle: number): boolean => !fits(angle),
          0,
          offered,
          radians(HANDSHAKE_OFFER_RESOLUTION),
        );
  return {
    lowered: (lowered * 180) / Math.PI,
    turn: (turn(lowered) * 180) / Math.PI,
  };
}

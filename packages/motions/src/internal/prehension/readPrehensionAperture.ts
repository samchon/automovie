import { PREHENSION_APERTURE_INTERCEPT } from "./PREHENSION_APERTURE_INTERCEPT";
import { PREHENSION_APERTURE_SLOPE } from "./PREHENSION_APERTURE_SLOPE";

/**
 * The peak grip aperture for an object width, metres.
 * Parameter width: The object's width across the grip, metres.
 * Parameter margin: The safety margin over the slope's share of the width,
 * metres; `APERTURE_INTERCEPT` when absent.
 * Returns: The aperture.
 */
export function readPrehensionAperture(
  width: number,
  margin: number = PREHENSION_APERTURE_INTERCEPT,
): number {
  return PREHENSION_APERTURE_SLOPE * width + margin;
}

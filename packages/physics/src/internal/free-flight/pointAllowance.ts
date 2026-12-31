import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import type { IFlightCase } from "./IFlightCase";

/**
 * Metres of possible loss of clearance per unit of the drift of the root.
 *
 * Turning about the root by an angle moves a point by at most its radius times that angle.
 * A ball centred at the mass keeps its occupied set when it turns. The drift of the root
 * already includes the drift of the centre of mass.
 */
export function pointAllowance({ ball, links, distance, angle }: IFlightCase): number {
  if (ball !== null || !links) return distance;
  const [x, y, z, radius] = links.balls;
  return upperSum(distance, upperProduct(angle, upperSum(radius!, upperHypot3(x!, y!, z!))));
}

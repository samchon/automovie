import type { IAutoMovieVector3 } from "@automovie/interface";

import { upperProduct } from "../clearance/upperProduct";
import { FRAME_BOUNDS } from "./FRAME_BOUNDS";
import type { IGapCase } from "./IGapCase";
import { restBound } from "./restBound";

/**
 * Bound how far a place that is fixed in a link goes against the root over a time, metres.
 *
 * It is 0 for a link without a movement of its own, however fast the body goes.
 *
 * @param spot The place in the axes of the link.
 */
export function boundStray(
  { length, rides }: Pick<IGapCase, "length" | "rides">,
  body: number,
  link: number,
  spot: IAutoMovieVector3,
): number {
  return length === 0 ? 0 : upperProduct(FRAME_BOUNDS.carry(rides(body, link), restBound(spot)).speed, length);
}

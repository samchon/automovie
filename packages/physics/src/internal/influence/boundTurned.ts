import type { IAutoMovieVector3 } from "@automovie/interface";

import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { FRAME_BLUR } from "./FRAME_BLUR";

/**
 * Bound the length of a vector that a frame turns into the world.
 *
 * A frame that is told may have axes whose products miss those of a rotation by 1e-4. The three rows together make a
 * vector longer by less than 1.6e-4 of its length then, and what is added is above that and all rounding.
 *
 * @param rotation Whether the axes come from a rotation constructed by the frame reader.
 */
export function boundTurned({ x, y, z }: IAutoMovieVector3, rotation: boolean = false): number {
  return upperProduct(upperHypot3(x, y, z), 1 + (rotation ? FRAME_BLUR : 1 / 4096));
}

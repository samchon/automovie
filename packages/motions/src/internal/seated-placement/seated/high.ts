import type { IAutoMovieMotionHumanSeated } from "@automovie/interface";

import type { IPopliteal as ISeatedPopliteal } from "./IPopliteal";
import { ratio as seatedRatio } from "../seated-2/ratio";
import { RATIO as SEATED_RATIO } from "./RATIO";

/**
 * Whether a seat is a high one for a body: above the band, so the feet cannot
 * stay on the floor and the body gets onto it by a step up or a swing of a
 * leg, then sits with the feet on its rests or hanging, as on a bar stool, a
 * saddle or a wall.
 * Parameter body: The body.
 * Parameter seat: The seat.
 * Parameter under: The floor's height under the feet, world metres; the ground's
 * 0 when absent.
 * Returns: Whether the seat is above the band.
 */
export function high(
  body: ISeatedPopliteal,
  seat: Pick<IAutoMovieMotionHumanSeated.ISeat, "at">,
  under: number = 0,
): boolean {
  return seatedRatio(body, seat, under) > SEATED_RATIO[1];
}

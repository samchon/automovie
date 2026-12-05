import type { IAutoMovieMotionHumanSeated } from "@automovie/interface";

import type { IPopliteal as ISeatedPopliteal } from "../seated/IPopliteal";
import { popliteal as seatedPopliteal } from "../seated/popliteal";

/**
 * The seat height's share of the popliteal height, the height measured from
 * the floor the feet stand on (floor).
 * Parameter body: The body.
 * Parameter seat: The seat.
 * Parameter under: The floor's height under the feet, world metres; the ground's
 * 0 when absent.
 * Returns: The ratio.
 */
export function ratio(
  body: ISeatedPopliteal,
  seat: Pick<IAutoMovieMotionHumanSeated.ISeat, "at">,
  under: number = 0,
): number {
  return (seat.at.y - under) / seatedPopliteal(body);
}

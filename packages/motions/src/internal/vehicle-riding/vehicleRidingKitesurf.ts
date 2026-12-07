import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import type { AutoMovieMotionHumanVehicleRiding } from "../../carrier/AutoMovieMotionHumanVehicleRiding";
import { waterGlide } from "./waterGlide";

/**
 * Follow a kiteboard's deck sites while taking the kite bar in both hands.
 * The deck stance responds to the kite's supplied pull.
 */
export function vehicleRidingKitesurf(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanVehicleRiding.IWaterGlide>,
): IAutoMovieMotionHumanPrepared {
  return waterGlide(context, "barHeld");
}

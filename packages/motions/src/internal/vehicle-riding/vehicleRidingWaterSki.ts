import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import type { AutoMovieMotionHumanVehicleRiding } from "../../carrier/AutoMovieMotionHumanVehicleRiding";
import { waterGlide } from "./waterGlide";

/**
 * Follow two ski sites while taking the tow handle in both hands. The
 * deck stance responds to the boat's supplied pull.
 */
export function vehicleRidingWaterSki(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanVehicleRiding.IWaterGlide>,
): IAutoMovieMotionHumanPrepared {
  return waterGlide(context, "towHeld");
}

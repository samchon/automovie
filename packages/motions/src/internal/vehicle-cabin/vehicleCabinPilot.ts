import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import type { AutoMovieMotionHumanVehicleCabin } from "../../carrier/AutoMovieMotionHumanVehicleCabin";
import { prepare } from "./prepare";

/**
 * Follow a moving yoke or stick with one hand while scanning an instrument
 * and moving the throttle with the other.
 */
export function vehicleCabinPilot(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanVehicleCabin.IPilot>,
): IAutoMovieMotionHumanPrepared {
  const { yoke, instrument, throttle }: AutoMovieMotionHumanVehicleCabin.IPilot = context.params;
  return prepare(context, yoke, instrument, throttle, {
    scan: "instrumentScan",
    stroke: "adjustThrottle",
  });
}

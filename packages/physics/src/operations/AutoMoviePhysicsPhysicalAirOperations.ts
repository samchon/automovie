import { prepareAirProjectile } from "../internal/physical-air/prepareAirProjectile";
import { prepareProjectileDragFlight as prepareDrag } from "../internal/projectile-flight/prepareProjectileDragFlight";
import { AIR_DENSITY as internalAIR_DENSITY } from "../internal/physical-air/AIR_DENSITY";

/** Shared physical air operations. */
export namespace AutoMoviePhysicsPhysicalAirOperations {
  export const prepareProjectile = prepareAirProjectile;
  export const prepareProjectileDragFlight = prepareDrag;
  export const AIR_DENSITY = internalAIR_DENSITY;
}

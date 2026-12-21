import { prepareAirProjectile } from "../internal/physical-air/prepareAirProjectile";
import { freeFallTime as fall } from "../internal/projectile-flight/freeFallTime";
import { solveBallFlight as flight } from "../internal/projectile-flight/solveBallFlight";
import { solveReboundFlight as rebound } from "../internal/projectile-flight/solveReboundFlight";
import { prepareProjectileDragFlight as prepareDrag } from "../internal/projectile-flight/prepareProjectileDragFlight";
import { AIR_DENSITY as internalAIR_DENSITY } from "../internal/physical-air/AIR_DENSITY";

/** Shared physical air operations. */
export namespace AutoMoviePhysicsPhysicalAirOperations {
  export const freeFallTime = fall;
  export const solveBallFlight = flight;
  export const solveReboundFlight = rebound;
  export const prepareProjectile = prepareAirProjectile;
  export const prepareProjectileDragFlight = prepareDrag;
  export const AIR_DENSITY = internalAIR_DENSITY;
}

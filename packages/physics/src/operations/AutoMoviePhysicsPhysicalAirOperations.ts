import { prepareAirProjectile } from "../internal/physical-air/prepareAirProjectile";
import { freeFallTime as fall } from "../internal/projectile-flight/freeFallTime";
import { prepareDragLanding as dragLanding } from "../internal/projectile-flight/prepareDragLanding";
import { prepareDragSweep as dragSweep } from "../internal/projectile-flight/prepareDragSweep";
import { prepareProjectileDragFlight as prepareDrag } from "../internal/projectile-flight/prepareProjectileDragFlight";
import { resolvePlaneImpact as planeImpact } from "../internal/projectile-flight/resolvePlaneImpact";
import { resolveSphereImpactResponse as sphereImpactResponse } from "../internal/projectile-flight/resolveSphereImpactResponse";
import { resolveSweptSphereBounds as sweptSphereBounds } from "../internal/projectile-flight/resolveSweptSphereBounds";
import { solveBallFlight as flight } from "../internal/projectile-flight/solveBallFlight";
import { solveReboundFlight as rebound } from "../internal/projectile-flight/solveReboundFlight";
import { AIR_DENSITY as internalAIR_DENSITY } from "../internal/physical-air/AIR_DENSITY";

/** Shared physical air operations. */
export namespace AutoMoviePhysicsPhysicalAirOperations {
  export const freeFallTime = fall;
  export const solveBallFlight = flight;
  export const solveReboundFlight = rebound;
  export const prepareProjectile = prepareAirProjectile;
  export const prepareProjectileDragFlight = prepareDrag;
  export const resolveSphereImpactResponse = sphereImpactResponse;
  export const resolveSweptSphereBounds = sweptSphereBounds;
  export const resolvePlaneImpact = planeImpact;
  export const prepareDragSweep = dragSweep;
  export const prepareDragLanding = dragLanding;
  export const AIR_DENSITY = internalAIR_DENSITY;
}

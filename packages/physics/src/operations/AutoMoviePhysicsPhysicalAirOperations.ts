import { AIR_DENSITY as internalAIR_DENSITY } from "../internal/physical-air/AIR_DENSITY";
import { prepareAirProjectile } from "../internal/physical-air/prepareAirProjectile";
import type { IAirDescent as AirDescent } from "../internal/projectile-flight/IAirDescent";
import type { IAirDescentProps as AirDescentProps } from "../internal/projectile-flight/IAirDescentProps";
import type { IBallisticLaunchResult as internalIBallisticLaunchResult } from "../internal/projectile-flight/IBallisticLaunchResult";
import { freeFallTime as fall } from "../internal/projectile-flight/freeFallTime";
import { prepareAirDescent as airDescent } from "../internal/projectile-flight/prepareAirDescent";
import { prepareDragLanding as dragLanding } from "../internal/projectile-flight/prepareDragLanding";
import { prepareDragSweep as dragSweep } from "../internal/projectile-flight/prepareDragSweep";
import { prepareProjectileDragFlight as prepareDrag } from "../internal/projectile-flight/prepareProjectileDragFlight";
import { resolvePlaneImpact as planeImpact } from "../internal/projectile-flight/resolvePlaneImpact";
import { resolveSphereImpactResponse as sphereImpactResponse } from "../internal/projectile-flight/resolveSphereImpactResponse";
import { resolveSweptSphereBounds as sweptSphereBounds } from "../internal/projectile-flight/resolveSweptSphereBounds";
import { solveAimedFlight as aimedFlight } from "../internal/projectile-flight/solveAimedFlight";
import { solveAimedLaunch as aimedLaunch } from "../internal/projectile-flight/solveAimedLaunch";
import { solveBallFlight as flight } from "../internal/projectile-flight/solveBallFlight";
import { solveBallisticLaunch as internalSolveBallisticLaunch } from "../internal/projectile-flight/solveBallisticLaunch";
import { solveReboundFlight as rebound } from "../internal/projectile-flight/solveReboundFlight";

/** Shared physical air operations. */
export namespace AutoMoviePhysicsPhysicalAirOperations {
  export type IAirDescentProps = AirDescentProps;
  export type IAirDescent = AirDescent;
  export type IBallisticLaunchResult = internalIBallisticLaunchResult;
  export const freeFallTime = fall;
  export const solveBallFlight = flight;
  /** Solve the flight that passes a point, through still air when the body has drag. */
  export const solveAimedFlight = aimedFlight;
  export const solveAimedLaunch = aimedLaunch;
  /** Solve closed-form ballistic launch duration and velocity (Drake `a09e1934`). */
  export const solveBallisticLaunch = internalSolveBallisticLaunch;
  export const solveReboundFlight = rebound;
  /** Prepare a body's descent through still air, under a canopy when it has one. */
  export const prepareAirDescent = airDescent;
  export const prepareProjectile = prepareAirProjectile;
  export const prepareProjectileDragFlight = prepareDrag;
  export const resolveSphereImpactResponse = sphereImpactResponse;
  export const resolveSweptSphereBounds = sweptSphereBounds;
  export const resolvePlaneImpact = planeImpact;
  export const prepareDragSweep = dragSweep;
  export const prepareDragLanding = dragLanding;
  export const AIR_DENSITY = internalAIR_DENSITY;
}

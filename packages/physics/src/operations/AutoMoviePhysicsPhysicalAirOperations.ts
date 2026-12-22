import { AIR_DENSITY as internalAIR_DENSITY } from "../internal/physical-air/AIR_DENSITY";
import { prepareAirProjectile } from "../internal/physical-air/prepareAirProjectile";
import type { IBallisticLaunchResult as internalIBallisticLaunchResult } from "../internal/projectile-flight/IBallisticLaunchResult";
import type { IVerticalDragFallResult as internalIVerticalDragFallResult } from "../internal/projectile-flight/IVerticalDragFallResult";
import { freeFallTime as fall } from "../internal/projectile-flight/freeFallTime";
import { prepareDragLanding as dragLanding } from "../internal/projectile-flight/prepareDragLanding";
import { prepareDragSweep as dragSweep } from "../internal/projectile-flight/prepareDragSweep";
import { prepareProjectileDragFlight as prepareDrag } from "../internal/projectile-flight/prepareProjectileDragFlight";
import { readVerticalDragFall as internalReadVerticalDragFall } from "../internal/projectile-flight/readVerticalDragFall";
import { resolvePlaneImpact as planeImpact } from "../internal/projectile-flight/resolvePlaneImpact";
import { resolveSphereImpactResponse as sphereImpactResponse } from "../internal/projectile-flight/resolveSphereImpactResponse";
import { resolveSweptSphereBounds as sweptSphereBounds } from "../internal/projectile-flight/resolveSweptSphereBounds";
import { solveAimedLaunch as aimedLaunch } from "../internal/projectile-flight/solveAimedLaunch";
import { solveBallFlight as flight } from "../internal/projectile-flight/solveBallFlight";
import { solveBallisticLaunch as internalSolveBallisticLaunch } from "../internal/projectile-flight/solveBallisticLaunch";
import { solveReboundFlight as rebound } from "../internal/projectile-flight/solveReboundFlight";
import { solveVerticalDragFall as internalSolveVerticalDragFall } from "../internal/projectile-flight/solveVerticalDragFall";

/** Shared physical air operations. */
export namespace AutoMoviePhysicsPhysicalAirOperations {
  export type IVerticalDragFallResult = internalIVerticalDragFallResult;
  export type IBallisticLaunchResult = internalIBallisticLaunchResult;
  export const freeFallTime = fall;
  export const solveBallFlight = flight;
  export const solveAimedLaunch = aimedLaunch;
  /** Solve closed-form ballistic launch duration and velocity (Drake `a09e1934`). */
  export const solveBallisticLaunch = internalSolveBallisticLaunch;
  export const solveReboundFlight = rebound;
  /** Solve exact 1-D vertical flight under quadratic air drag (MuJoCo `da8449a12f`). */
  export const solveVerticalDragFall = internalSolveVerticalDragFall;
  /** Read exact 1-D vertical quadratic-drag state at a flight instant. */
  export const readVerticalDragFall = internalReadVerticalDragFall;
  export const prepareProjectile = prepareAirProjectile;
  export const prepareProjectileDragFlight = prepareDrag;
  export const resolveSphereImpactResponse = sphereImpactResponse;
  export const resolveSweptSphereBounds = sweptSphereBounds;
  export const resolvePlaneImpact = planeImpact;
  export const prepareDragSweep = dragSweep;
  export const prepareDragLanding = dragLanding;
  export const AIR_DENSITY = internalAIR_DENSITY;
}

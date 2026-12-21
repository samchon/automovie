import { AutoMovieGeometryResultOperations } from "@automovie/geometry";
import type { IAutoMovieGarmentFabric } from "@automovie/interface";

import type { AutoMoviePhysicsGarmentFabric as Fabric } from "../../garment/AutoMoviePhysicsGarmentFabric";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;

/**
 * Kelvin-Voigt creep under constant load. The homogeneous solution of
 * tau * strain' + strain = load / K decays exponentially. Use expm1 for
 * short steps and check the final constitutive balance in force units.
 */
export function stepFabricCoupon(
  fabric: IAutoMovieGarmentFabric,
  step: Fabric.IStep,
): Fabric.Result<Fabric.IResponse> {
  const { strain, load, duration, tolerance, mode } = step;
  if (![strain, load, duration, tolerance].every(Number.isFinite) ||
      !(duration > 0 && tolerance >= 0))
    return refuseGeometry("measurement", "Invalid coupon load, duration or tolerance", { value: step });
  const stiffness: number = fabric[mode];
  const target: number = load / stiffness;
  const exponent: number = fabric.damping === 0
    ? -Infinity
    : -duration / fabric.damping;
  const short: boolean = exponent > -Math.LN2;
  const fraction: number = short ? -Math.expm1(exponent) : 1;
  const decay: number = short ? 1 - fraction : Math.exp(exponent);
  const change: number = target - strain;
  const next: number = short
    ? strain + change * fraction
    : target - change * decay;
  const viscous: number = stiffness * (change * decay);
  const residual: number = Math.abs(load - (stiffness * next + viscous));
  if (
    !(Number.isFinite(next) &&
    Number.isFinite(residual) &&
    residual <= tolerance)
  )
    return refuseGeometry("measurement", "Coupon load residual exceeds tolerance", {
      path: "step", value: residual, expected: `At most ${tolerance} N/m`,
    });
  if (mode === "shear" ? Math.max(Math.abs(strain), Math.abs(next)) >= 1 :
      Math.min(strain, next) <= -0.5)
    return refuseGeometry("measurement", "Coupon metric loses positive area", { value: next });
  return { success: true, value: { strain: next, residual } };
}

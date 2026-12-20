import type { AutoMoviePhysicsWaterSurface } from "../../fluid/AutoMoviePhysicsWaterSurface";
import type { IKernelRefusal } from "../motion-validation/IKernelRefusal";

/** Build a water surface refusal; the feasible range defaults to none. */
export function refuseWaterSurface(
  type: AutoMoviePhysicsWaterSurface.RefusalKind,
  axis: string,
  value: number,
  fix: string,
  feasible: IKernelRefusal["feasible"] = null,
): IKernelRefusal<AutoMoviePhysicsWaterSurface.RefusalKind> {
  return { success: false, type, axis, value, feasible, fix };
}

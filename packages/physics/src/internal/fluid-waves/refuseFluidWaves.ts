import type { AutoMoviePhysicsFluidWaves } from "../../fluid/AutoMoviePhysicsFluidWaves";
import type { IKernelRefusal } from "../motion-validation/IKernelRefusal";

/** Build a fluid surface refusal; the feasible range defaults to none. */
export function refuseFluidWaves(
  type: AutoMoviePhysicsFluidWaves.RefusalKind,
  axis: string,
  value: number,
  fix: string,
  feasible: IKernelRefusal["feasible"] = null,
): IKernelRefusal<AutoMoviePhysicsFluidWaves.RefusalKind> {
  return { success: false, type, axis, value, feasible, fix };
}

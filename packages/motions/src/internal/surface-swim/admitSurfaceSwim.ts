import type { IAutoMovieMotionHumanBase } from "@automovie/interface";

import type { IAdmittedSurfaceSwim } from "./IAdmittedSurfaceSwim";
import { requireSurfaceSwimWater } from "./requireSurfaceSwimWater";
import { HumanMotionBound } from "../human-refusal-diagnostics/HumanMotionBound";

/** Admit a stationary stroke on its declared water plane. */
export function admitSurfaceSwim({
  stroke,
  cycles: requested,
  water: declaredWater,
}: IAutoMovieMotionHumanBase.IMeasureSwim): IAdmittedSurfaceSwim {
  const water: number = requireSurfaceSwimWater(declaredWater);
  const cycles: number = HumanMotionBound.integer(
    "cycles",
    requested ?? (stroke === "falter" ? 1 : 3),
  );
  if (stroke === "falter")
    HumanMotionBound.within("cycles", cycles, 1, 1);
  return { cycles, water };
}

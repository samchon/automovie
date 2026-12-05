import type { IAutoMovieMotionHumanBase } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { requireSurfaceSwimWater } from "./requireSurfaceSwimWater";

/** Admit a stationary stroke on its declared water plane. */
export function admitSurfaceSwim({
  stroke,
  cycles: requested,
  water: declaredWater,
}: IAutoMovieMotionHumanBase.IMeasureSwim): IAdmittedSurfaceSwim {
  const water: number = requireSurfaceSwimWater(declaredWater);
  const cycles: number = AutoMovieMotionHumanRefusal.Bound.integer(
    "cycles",
    requested ?? (stroke === "falter" ? 1 : 3),
  );
  if (stroke === "falter")
    AutoMovieMotionHumanRefusal.Bound.within("cycles", cycles, 1, 1);
  return { cycles, water };
}

interface IAdmittedSurfaceSwim {
  cycles: number;
  water: number;
}

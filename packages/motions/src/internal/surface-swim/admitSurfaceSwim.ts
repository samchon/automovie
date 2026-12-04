import type { IAutoMovieMotionHumanBase } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** Admit a stationary stroke on its declared water plane. */
export function admitSurfaceSwim({
stroke,
cycles: requested,
water,
}: IAutoMovieMotionHumanBase.IMeasureSwim): { cycles: number; water: number } {
if (water === undefined || !Number.isFinite(water)) {
  throw new AutoMovieMotionHumanRefusal({
    kind: "base",
    axis: "water",
    value: water,
    reason: "the swim has no declared water surface",
    fix: "give the water's height in world metres",
  });
}
const cycles: number = AutoMovieMotionHumanRefusal.Bound.integer(
  "cycles",
  requested ?? (stroke === "falter" ? 1 : 3),
);
if (stroke === "falter")
  AutoMovieMotionHumanRefusal.Bound.within("cycles", cycles, 1, 1);
return { cycles, water };
}

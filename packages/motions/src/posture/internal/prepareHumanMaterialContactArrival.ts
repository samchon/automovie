import { AutoMovieEngineMath } from "@automovie/engine";
import type { IAutoMovieMotionHumanContactWindow } from "@automovie/interface";

import type { IHumanMaterialContactArrivalResult } from "../../internal/material-contact/timing/IHumanMaterialContactArrivalResult";

/*
 * Find a finite face's first downward crossing in a prepared flight. Brackets
 * are at most 1/120 s wide and refined to a microsecond after a sign change.
 * Entry through the side with an already embedded exterior gives no top-face
 * contact there.
 *
 * Every sample is read: the clearance comes from a posed body's exterior,
 * which has no closed form or derivative bound that could prove a skipped
 * bracket free of a brief contact. A caller can still read a face proven at
 * rest once (`still`).
 */
export function prepareHumanMaterialContactArrival(
  duration: number,
): (
  read: (t: number) => IAutoMovieMotionHumanContactWindow.IMaterial | undefined,
) => IHumanMaterialContactArrivalResult | undefined {
  const count: number = Math.max(1, Math.ceil(duration * 120));
  const times: number[] = Array.from(
    { length: count },
    (_: unknown, i: number): number => duration * ((i + 1) / count),
  );
  return (
    read: (
      t: number,
    ) => IAutoMovieMotionHumanContactWindow.IMaterial | undefined,
  ): IHumanMaterialContactArrivalResult | undefined => {
    function sample(t: number): number {
      return read(t)?.clearance ?? 1;
    }
    let low: number = 0;
    let before: number = sample(low);
    if (before <= 0) return undefined;
    for (const high of times) {
      const after: number = sample(high);
      if (before > 0 && after <= 0) {
        const t: number = AutoMovieEngineMath.bracketedCrossing({
          f: sample,
          low,
          high,
          known: { low: before, high: after },
          past: (clearance: number): boolean => clearance <= 0,
          tolerance: 1e-6,
        }).high;
        const material:
          | IAutoMovieMotionHumanContactWindow.IMaterial
          | undefined = read(t);
        if (material !== undefined && material.clearance >= -1e-4)
          return { time: t, material };
      }
      low = high;
      before = after;
    }
    return undefined;
  };
}

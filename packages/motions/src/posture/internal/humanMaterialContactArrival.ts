import type { IAutoMovieMotionHumanContactWindow } from "@automovie/interface";
import type { IHumanMaterialContactArrivalResult } from "./IHumanMaterialContactArrivalResult";
import { AutoMovieEngineMath } from "@automovie/engine";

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
export function humanMaterialContactArrival(
  duration: number,
  read: (
    seconds: number,
  ) => IAutoMovieMotionHumanContactWindow.IMaterial | undefined,
): IHumanMaterialContactArrivalResult | undefined {
  function sample(time: number): number {
    return read(time)?.clearance ?? 1;
  }
  const count: number = Math.max(1, Math.ceil(duration * 120));
  let low: number = 0;
  let before: number = sample(low);
  if (before <= 0) return undefined;
  for (let i: number = 1; i <= count; ++i) {
    const high: number = duration * (i / count);
    const after: number = sample(high);
    if (before > 0 && after <= 0) {
      const seconds: number = AutoMovieEngineMath.bracketedCrossing({
        f: sample,
        low,
        high,
        known: { low: before, high: after },
        past: (clearance: number): boolean => clearance <= 0,
        tolerance: 1e-6,
      }).high;
      const material:
        | IAutoMovieMotionHumanContactWindow.IMaterial
        | undefined = read(seconds);
      if (material !== undefined && material.clearance >= -1e-4)
        return { seconds, material };
    }
    low = high;
    before = after;
  }
  return undefined;
}

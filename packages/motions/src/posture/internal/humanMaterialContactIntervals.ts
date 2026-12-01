import type { IHumanMaterialContactInterval } from "./IHumanMaterialContactInterval";
import { AutoMovieEngineMath } from "@automovie/engine";

/*
 * Bracket dry contact intervals on a sampled action clock. A nonpositive gap
 * is bearing. Playback consumes the returned immutable intervals.
 *
 * Every grid sample is read: the gap is an opaque callback over a posed
 * body, so no interval can be certified without its samples.
 */
export function humanMaterialContactIntervals(
  from: number,
  to: number,
  gap: (seconds: number) => number,
): IHumanMaterialContactInterval[] {
  if (to <= from) return [];
  const count: number = Math.max(1, Math.ceil((to - from) * 120));
  let low: number = from;
  let before: number = gap(low);
  let open: number | undefined = before <= 0 ? from : undefined;
  const windows: IHumanMaterialContactInterval[] = [];
  for (let i: number = 1; i <= count; ++i) {
    const high: number = i === count ? to : from + ((to - from) * i) / count;
    const after: number = gap(high);
    const entering: boolean = after <= 0;
    if (before <= 0 !== entering) {
      const at: ReturnType<typeof AutoMovieEngineMath.bracketedCrossing> =
        AutoMovieEngineMath.bracketedCrossing({
          f: gap,
          low,
          high,
          known: { low: before, high: after },
          past: (clearance: number): boolean => clearance <= 0 === entering,
          tolerance: 1e-6,
        });
      if (entering) open = at.high;
      else if (open !== undefined) {
        if (at.low > open) windows.push({ from: open, to: at.low });
        open = undefined;
      }
    }
    low = high;
    before = after;
  }
  if (open !== undefined && to > open) windows.push({ from: open, to });
  return windows;
}

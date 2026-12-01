import type { IHumanMaterialContactInterval } from "./IHumanMaterialContactInterval";
import { AutoMovieEngineMath } from "@automovie/engine";

/*
 * Bracket dry contact intervals on a sampled action clock. A nonpositive gap
 * is bearing. Playback consumes the returned immutable intervals.
 *
 * Every grid sample is read: the gap is an opaque callback over a posed
 * body, so no interval can be certified without its samples.
 */
export function prepareHumanMaterialContactIntervals(
  start: number,
  end: number,
): (gap: (t: number) => number) => IHumanMaterialContactInterval[] {
  if (end <= start) return (): IHumanMaterialContactInterval[] => [];
  const count: number = Math.max(1, Math.ceil((end - start) * 120));
  const times: number[] = Array.from(
    { length: count },
    (_: unknown, k: number): number =>
      k + 1 === count ? end : start + ((end - start) * (k + 1)) / count,
  );
  return (gap: (t: number) => number): IHumanMaterialContactInterval[] => {
    let low: number = start;
    let before: number = gap(low);
    let open: number | undefined = before <= 0 ? start : undefined;
    const windows: IHumanMaterialContactInterval[] = [];
    for (const high of times) {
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
    if (open !== undefined && end > open)
      windows.push({ from: open, to: end });
    return windows;
  };
}

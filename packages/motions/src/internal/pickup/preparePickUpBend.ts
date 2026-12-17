import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import { bendPickUpCurve } from "./bendPickUpCurve";

/**
 * Keep the translated source rows and unit pulses of a private excursion.
 * A zero offset needs no split grid. Live curves always take a fresh read.
 */
export function preparePickUpBend(
  source: IAutoMovieMotionHumanPreparedCurve,
  start: number,
  peak: number,
  end: number,
  fixed: boolean,
): (change: readonly number[]) => IAutoMovieMotionHumanPreparedCurve {
  type Curve = IAutoMovieMotionHumanPreparedCurve;
  if (!fixed)
    return (change: readonly number[]): Curve =>
      bendPickUpCurve(source, start, peak, end, change);
  const rows: { axis: number; row: number[]; weight: number[] }[] = [];
  let grid: Pick<Curve, "times" | "width" | "degree"> | undefined;
  function retain(axis: number, row: number[], weight: number[]): void {
    rows.push({ axis, row, weight });
  }
  return (change: readonly number[]): Curve => {
    if (grid === undefined) {
      const first: Curve = bendPickUpCurve(
        source,
        start,
        peak,
        end,
        change,
        retain,
      );
      if (first !== source)
        grid =
          { times: first.times.slice(), width: first.width, degree: first.degree };
      return first;
    }
    if (change.every((value: number): boolean => value === 0)) return source;
    const { times, width, degree } = grid;
    const coefficients: number[] = [];
    for (const { axis, row, weight } of rows)
      for (let k: number = 0; k <= degree; ++k)
        coefficients.push((row[k] ?? 0) + (weight[k] ?? 0) * change[axis]!);
    return { times: times.slice(), width, degree, coefficients };
  };
}

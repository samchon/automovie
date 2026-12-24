import type {
  IAutoMovieInspectionGrid,
  IAutoMovieInspectionKindStyle,
  IAutoMovieInspectionLegendEntry,
  IAutoMovieMark,
} from "@automovie/interface";

import { spanGridLines } from "./spanGridLines";

/** The legend's count of a grid's lines that are drawn without a mark. */
export function legendInspectionGrid(
  grid: IAutoMovieInspectionGrid,
  marks: readonly IAutoMovieMark[],
  style: IAutoMovieInspectionKindStyle | undefined,
): IAutoMovieInspectionLegendEntry[] {
  if (style === undefined) return [];
  let count: number = -marks.filter(
    ({ kind }: IAutoMovieMark): boolean => kind === "grid",
  ).length;
  for (const axis of ["x", "z"] as const) {
    const { first, last }: ReturnType<typeof spanGridLines> = spanGridLines(
      grid.min[axis],
      grid.max[axis],
      grid.step,
    );
    count += Math.max(0, last - first + 1);
    if (first <= 0 && last >= 0) --count;
  }
  return count === 0 ? [] : [{ label: style.label, color: style.color, count }];
}

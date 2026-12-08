import type { IAutoMovieInspectionPickPoint } from "@automovie/interface";

import { list } from "./list";
import { readInspectionNumber } from "./readInspectionNumber";

/**
 * The `u:v` points of a comma-separated text, each fraction in [0, 1].
 */
export function picks(
  text: string | null | undefined,
): IAutoMovieInspectionPickPoint[] {
  return list(text).map((item: string): IAutoMovieInspectionPickPoint => {
    const halves: string[] = item.split(":");
    const u: number | null =
      halves.length === 2 ? readInspectionNumber(halves[0]!) : null;
    const v: number | null =
      halves.length === 2 ? readInspectionNumber(halves[1]!) : null;
    if (u === null || v === null || u < 0 || u > 1 || v < 0 || v > 1)
      throw new Error(
        `Inspection pick "${item}" is not u:v with both fractions of the picture in [0, 1]`,
      );
    return { u, v };
  });
}

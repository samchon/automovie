import type { IAutoMovieInspectionLegendEntry } from "@automovie/interface";

import { COLOR } from "./COLOR";
import type { ILegendOfWitness } from "./ILegendOfWitness";
import { POSSIBLE_COLOR } from "./POSSIBLE_COLOR";

/**
 * Legend entries for the confirmed and possible cubes drawn.
 */
export function legendOf(
  witnesses: readonly ILegendOfWitness[],
): IAutoMovieInspectionLegendEntry[] {
  const confirmed: number = witnesses.filter(
    ({ color }: { color: number }): boolean => color === COLOR,
  ).length;
  const legend: IAutoMovieInspectionLegendEntry[] = [];
  if (confirmed !== 0)
    legend.push({ label: "production error", color: COLOR, count: confirmed });
  if (confirmed !== witnesses.length)
    legend.push({
      label: "possible production error",
      color: POSSIBLE_COLOR,
      count: witnesses.length - confirmed,
    });
  return legend;
}

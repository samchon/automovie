import type { IAutoMovieInspectionLegendEntry } from "@automovie/interface";

import type { IAutoMovieRenderPass } from "../../scene/viewer/IAutoMovieRenderPass";

/**
 * The surface colours a pass puts in the legend, each with the number of
 * surfaces shaded; nothing when no surface is drawn.
 */
export function surfaceLegend(
  pass: Pick<IAutoMovieRenderPass, "surfaces">,
  count: number,
): IAutoMovieInspectionLegendEntry[] {
  if (count === 0) return [];
  return (pass.surfaces ?? []).flatMap(
    ({
      legend,
      color,
    }: IAutoMovieRenderPass.ISurfaceColor): IAutoMovieInspectionLegendEntry[] =>
      legend === undefined ? [] : [{ label: legend, color, count }],
  );
}

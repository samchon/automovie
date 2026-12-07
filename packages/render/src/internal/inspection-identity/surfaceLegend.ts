import type {
  IAutoMovieInspectionLegendEntry,
  IAutoMovieInspectionRequest,
} from "@automovie/interface";

import { INSPECTION_PALETTE } from "./INSPECTION_PALETTE";

/**
 * The two surface colours of the faces shade with the number of surfaces
 * shaded, or nothing under any other shade or with surfaces off.
 */
export function surfaceLegend(
  request: IAutoMovieInspectionRequest,
  count: number,
): IAutoMovieInspectionLegendEntry[] {
  if (request.shade !== "faces" || !request.surface || count === 0) return [];
  return [
    {
      label: "surface front",
      color: INSPECTION_PALETTE.front,
      count,
    },
    {
      label: "surface back",
      color: INSPECTION_PALETTE.back,
      count,
    },
  ];
}

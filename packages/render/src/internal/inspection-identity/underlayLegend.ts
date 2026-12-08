import type {
  IAutoMovieInspectionLegendEntry,
  IAutoMovieInspectionRequest,
} from "@automovie/interface";

import type { IInspectionUnderlayPlacement } from "../diagnostic-overlays/IInspectionUnderlayPlacement";

/**
 * The underlay's legend entry, which reads its calibration back from the still:
 * its metres per pixel and its turn from x toward z in the top view, so a
 * misread scale bar or a turned plan shows as numbers. It carries the plain
 * white the unlit plane multiplies the image by.
 */
export function underlayLegend(
  request: IAutoMovieInspectionRequest,
  placement: IInspectionUnderlayPlacement | null,
): IAutoMovieInspectionLegendEntry[] {
  if (request.underlay === null || placement === null) return [];
  const degrees: number = Number(
    ((placement.turn * 180) / Math.PI).toPrecision(6),
  );
  return [
    {
      label: `underlay ${request.underlay.name} at ${Number(placement.metresPerPixel.toPrecision(6))} m per pixel, turned ${degrees} degrees`,
      color: 0xffffff,
      count: 1,
    },
  ];
}

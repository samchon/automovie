import type { IAutoMovieMark } from "@automovie/interface";

import type { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import { INSPECTION_PALETTE } from "./INSPECTION_PALETTE";

/**
 * Colour of an unflagged crossing. Every crossing is flagged, so it only keeps
 * the kind's colour apart from the layers'.
 */
const CROSSING: number = 0x39ff14;

/**
 * Draw a horizontal cut through a worn outfit as world marks: each layer's
 * contours as lines at the cut's height, and each point where two layers cross
 * as a flagged point.
 */
export function markGarmentSlice(
  props: AutoMovieRenderInspection.IMarkGarmentSliceProps,
): IAutoMovieMark[] {
  const { slice } = props;
  const root: string = props.path === "" ? "slice" : `${props.path}/slice`;
  const stages: typeof INSPECTION_PALETTE.stage = INSPECTION_PALETTE.stage;
  if (slice.layers.length > stages.length)
    throw new Error(
      `The slice at ${slice.height} m has ${slice.layers.length} layers, but only ${stages.length} distinct layer colours exist; cut fewer layers at once`,
    );
  const marks: IAutoMovieMark[] = [];
  slice.layers.forEach(({ layer, contours }, order: number): void => {
    for (const { points, closed } of contours) {
      const line: number[] = [];
      for (let i: number = 0; i < points.length; i += 2)
        line.push(points[i]!, slice.height, points[i + 1]!);
      marks.push({
        path: `${root}/${layer}`,
        kind: `slice/${layer}`,
        label: `slice of ${layer}`,
        color: stages[order]!.color,
        shape: { type: "polyline", points: line, closed },
        flagged: false,
        anchor: null,
      });
    }
  });
  slice.crossings.forEach(({ layers, x, z }, order: number): void => {
    marks.push({
      path: `${root}/crossing/${layers[0]}/${layers[1]}/${order}`,
      kind: "slice-crossing",
      label: "layer crossing",
      color: CROSSING,
      shape: { type: "points", points: [x, slice.height, z] },
      flagged: true,
      anchor: null,
    });
  });
  return marks;
}

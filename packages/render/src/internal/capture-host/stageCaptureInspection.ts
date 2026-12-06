import type {
  AutoMovieInspectionShade,
  IAutoMovieCaptureSelection,
  IAutoMovieInspectionRequest,
} from "@automovie/interface";

import type { ICaptureStage } from "./ICaptureStage";
import { passDrawsColors } from "./passDrawsColors";

/**
 * The plan's inspection with a cell's pass, selection and stage.
 *
 * A stage hides its absent parts after the request's own hides, and its stage
 * colours come before the request's own colours, so an explicit assignment
 * still wins where both match. A pass that draws no colour assignment takes no
 * stage colour, so `stages=color` over a `faces` or `normal` pass hides as
 * `plain` does instead of failing every such cell.
 */
export function stageCaptureInspection(
  inspection: IAutoMovieInspectionRequest,
  pass: AutoMovieInspectionShade,
  selection: IAutoMovieCaptureSelection,
  staged: Pick<ICaptureStage, "hide" | "color"> | null,
): IAutoMovieInspectionRequest {
  return {
    ...inspection,
    shade: pass,
    parts: [...selection.parts],
    ...(staged === null
      ? {}
      : {
          hide: staged.hide.slice(),
          color: passDrawsColors(pass)
            ? staged.color.slice()
            : inspection.color,
        }),
  };
}

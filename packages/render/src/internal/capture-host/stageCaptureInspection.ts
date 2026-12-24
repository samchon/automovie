import type {
  IAutoMovieCaptureSelection,
  IAutoMovieInspectionPass,
  IAutoMovieInspectionRequest,
} from "@automovie/interface";

import type { ICaptureStage } from "./ICaptureStage";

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
  pass: Pick<IAutoMovieInspectionPass, "id" | "colors">,
  selection: IAutoMovieCaptureSelection,
  staged: Pick<ICaptureStage, "hide" | "color"> | null,
): IAutoMovieInspectionRequest {
  return {
    ...inspection,
    shade: pass.id,
    parts: [...selection.parts],
    ...(staged === null
      ? {}
      : {
          hide: staged.hide.slice(),
          color: pass.colors ? staged.color.slice() : inspection.color,
        }),
  };
}

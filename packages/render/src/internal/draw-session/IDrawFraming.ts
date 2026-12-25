import type {
  IAutoMovieConstraintError,
  IAutoMovieInspectionRequest,
} from "@automovie/interface";

import type { IAutoMovieRenderViewerSubjectBounds } from "../../scene/viewer/IAutoMovieRenderViewerSubjectBounds";

/**
 * One measured framing of a fitted view: copies of the selection and span of
 * seconds it was measured over, and the box it found.
 */
export interface IDrawFraming {
  /** The request fields that change what the framing measures. */
  request: Pick<
    IAutoMovieInspectionRequest,
    "parts" | "hide" | "surface" | "marks" | "trail" | "reach" | "ticks"
  >;

  /** The framing seconds, in call order. */
  frame: readonly number[];

  /** The union of what the inspection leaves drawn, or null for nothing. */
  bounds: IAutoMovieRenderViewerSubjectBounds | null;

  /** That the focus of the view framed nothing, if it did. */
  findings: readonly IAutoMovieConstraintError[];
}

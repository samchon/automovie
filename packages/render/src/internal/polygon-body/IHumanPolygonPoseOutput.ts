import type { IAutoMovieRenderFigureSkeleton } from "../../scene/skeletal/IAutoMovieRenderFigureSkeleton";

/** The skeleton output one polygon pose sample reads. */
export type IHumanPolygonPoseOutput = Pick<
  IAutoMovieRenderFigureSkeleton.IOutput,
  "posed" | "compression"
>;

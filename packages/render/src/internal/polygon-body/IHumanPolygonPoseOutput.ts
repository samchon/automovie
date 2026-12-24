import type { IAutoMovieFigureSkeleton } from "@automovie/interface";

/** The skeleton output one polygon pose sample reads. */
export type IHumanPolygonPoseOutput = Pick<
  IAutoMovieFigureSkeleton.IOutput,
  "posed" | "compression"
>;

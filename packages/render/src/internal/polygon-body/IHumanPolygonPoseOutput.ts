import type { IAutoMovieHumanSkeleton } from "@automovie/interface";

/** The skeleton output one polygon pose sample reads. */
export type IHumanPolygonPoseOutput = Pick<
  IAutoMovieHumanSkeleton.IOutput,
  "posed" | "compression"
>;

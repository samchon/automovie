import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";
import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import { observePlacedInspection } from "./observePlacedInspection";

/**
 * Observe the settled scene on its delivery camera before inspection.
 *
 * Raster audit is available to capture and delivery. Shot-local placements
 * omit film-clock placement. Refuse mismatched diagnostic time or frame.
 */
export function observeAutoMoviePlacedInspection(
  subject: IAutoMovieRenderDrawScene,
  seconds: number,
  mode: IAutoMovieRenderDrawScene.IPlacedSample["mode"],
  auditRaster?: IAutoMovieRenderDrawScene.IPlacedSample["auditRaster"],
  byShot: boolean = false,
): IAutoMovieInspectionDiagnostics | undefined {
  return observePlacedInspection(subject, seconds, mode, auditRaster, byShot);
}

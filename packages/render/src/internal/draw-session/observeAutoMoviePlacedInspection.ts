import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";
import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import { observePlacedInspection } from "./observePlacedInspection";

/**
 * Read production diagnostics once from a settled scene and its delivery
 * camera.
 *
 * Call after the outer seek is ready, before inspection changes the scene.
 * The subject's raster determines the delivery projection regardless of the
 * review view. The offscreen capture and delivery hosts supply the actual
 * raster audit context; the Viewer never does.
 *
 * The sample offers the subject's synchronous `place` only when the placement
 * was its film-clock `seek`. A transition's outgoing shot placed by
 * `seekShot` lies on a clock `place` cannot reach, so its sample offers none,
 * and a check that would place other seconds and the drawn one again leaves
 * the shot as placed instead of putting the live entry there.
 *
 * @param subject Subject whose placement has completed.
 * @param seconds Film second at which the subject was placed.
 * @param mode Host that requested this observation.
 * @param auditRaster Optional offscreen renderer and sample factor for a
 *   capture or delivery.
 * @param byShot Whether the subject was placed by `seekShot`; absent or false
 *   for `seek`.
 * @returns The producer's findings and coverage at the subject clock, or
 *   undefined when diagnostics are absent.
 * @throws {Error} If the producer returns another sample's time or frame.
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

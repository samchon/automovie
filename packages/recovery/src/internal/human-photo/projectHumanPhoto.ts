import type { AutoMovieVector2Tuple, AutoMovieVector3Tuple, IAutoMovieRecoveryError, IAutoMovieResult } from "@automovie/interface";

import type { AutoMovieRecoveryHumanPhoto as Photo } from "../../photo/AutoMovieRecoveryHumanPhoto";
import { createRecoveryCameraChart } from "../camera-calibration/createRecoveryCameraChart";
import { transformRecoveryMapPoint } from "../camera-calibration/transformRecoveryMapPoint";
import { recoveryFinding } from "../operation-results/recoveryFinding";
import { checkPhotoRotation } from "../photo-recovery/checkPhotoRotation";
import type { IRecoveryPhotoLens } from "../photo-recovery/IRecoveryPhotoLens";
import { sampleRecoveryPhotoLens } from "../photo-recovery/sampleRecoveryPhotoLens";

/** Score the observation's visible set, never the intersection of the two site sets. */
export function projectHumanPhoto(
  view: Photo.IProjectionView,
  candidate: Photo.IProjectionCandidate,
): IAutoMovieResult<Photo.IProjection, IAutoMovieRecoveryError, null> {
  function refuse(path: string, reason: string): IAutoMovieResult.IFailure<null, IAutoMovieRecoveryError.IDiagnostic> {
    return { success: false, value: null, errors: [recoveryFinding(path, "refused", reason)] };
  }
  const { width, height, pose, camera, mask } = view;
  const size: number = width * height;
  if (![width, height, size].every((n: number): boolean => Number.isSafeInteger(n) && n > 0))
    return refuse("$input.view", "Use a positive, representable image extent.");
  if (camera.uncertaintyPx !== null && !(Number.isFinite(camera.uncertaintyPx) && camera.uncertaintyPx >= 0))
    return refuse("$input.view.camera.uncertaintyPx", "Supply a finite nonnegative uncertainty or null.");
  const chart = createRecoveryCameraChart(view, "$input.view.camera");
  if (!chart.success) return chart;
  const problem: string | null = checkPhotoRotation(pose.rotation);
  if (problem) return refuse("$input.view.pose.rotation", problem);
  if (!pose.translation.every(Number.isFinite))
    return refuse("$input.view.pose.translation", "Supply a finite camera translation.");
  const lens: IRecoveryPhotoLens = { matrix: chart.value.matrix, distortion: null };
  const sites = new Map<string, Photo.IProjectedSite>();
  let squared: number = 0;
  for (const [id, observed] of view.visible) {
    const [x, y] = observed.pixel;
    const confidence: number | null = observed.confidence;
    // Pixel centres are integral. The top-left pixel starts at (-0.5,-0.5).
    if (!id.trim() || !(x >= -0.5 && x < width - 0.5 && y >= -0.5 && y < height - 0.5) ||
      (confidence !== null && !(confidence >= 0 && confidence <= 1)))
      return refuse("$input.view.visible", "Check the site name, corrected pixel and optional detector score.");
    const point = candidate.visible.get(id);
    if (!point || !point.every(Number.isFinite))
      return refuse("$input.candidate.visible", "Every observed site requires a visible finite counterpart.");
    const position: AutoMovieVector3Tuple = transformRecoveryMapPoint(pose, point).camera;
    if (!(position[2] > 0) || !position.every(Number.isFinite))
      return refuse("$input.candidate.visible", "A required site has no finite positive camera depth.");
    const pixel: AutoMovieVector2Tuple = sampleRecoveryPhotoLens(
      position[0] / position[2], position[1] / position[2], lens,
    ).pixel;
    if (!(pixel[0] >= -0.5 && pixel[0] < width - 0.5 && pixel[1] >= -0.5 && pixel[1] < height - 0.5))
      return refuse("$input.candidate.visible", "A required projection left the image.");
    const errorPx: number = Math.hypot(pixel[0] - x, pixel[1] - y);
    squared += errorPx * errorPx;
    sites.set(id, { pixel, errorPx, confidence });
  }
  let validPixels: number = 0;
  let union: number = 0;
  let intersection: number = 0;
  if (mask) {
    const projected: Uint8Array | undefined = candidate.mask;
    if (mask.length !== size || projected?.length !== size)
      return refuse("$input.mask", "Use two complete silhouettes on the same pixel grid.");
    for (let i: number = 0; i < size; ++i) {
      const seen: number = mask[i]!;
      const predicted: number = projected[i]!;
      if ((seen > 1 && seen !== 255) || predicted > 1)
        return refuse("$input.mask", "Only the observed silhouette can exclude pixels.");
      if (seen === 255) continue;
      ++validPixels;
      if (seen || predicted) ++union;
      if (seen && predicted) ++intersection;
    }
  }
  return {
    success: true,
    value: {
      sites, rmsPx: sites.size ? Math.sqrt(squared / sites.size) : null,
      validPixels, union, intersection, iou: union ? intersection / union : null,
    },
  };
}

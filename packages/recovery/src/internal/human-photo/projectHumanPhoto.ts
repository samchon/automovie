import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieResult,
} from "@automovie/interface";
import type { IAutoMovieRecoveryError } from "../contracts";

import type { AutoMovieRecoveryHumanPhoto } from "../../photo/AutoMovieRecoveryHumanPhoto";
import { transformRecoveryMapPoint } from "../camera-calibration/transformRecoveryMapPoint";
import { recoveryFinding } from "../operation-results/recoveryFinding";
import type { IRecoveryPhotoLens } from "../photo-recovery/IRecoveryPhotoLens";
import { checkPhotoRotation } from "../photo-recovery/checkPhotoRotation";
import { preparePhotoChart } from "../photo-recovery/preparePhotoChart";
import { sampleRecoveryPhotoLens } from "../photo-recovery/sampleRecoveryPhotoLens";

/**
 * Score the observation's visible set. A site that the candidate does not show
 * is named, so a score over fewer sites is never taken for a whole one.
 */
export function projectHumanPhoto(
  view: AutoMovieRecoveryHumanPhoto.IProjectionView,
  candidate: AutoMovieRecoveryHumanPhoto.IProjectionCandidate,
): IAutoMovieResult<AutoMovieRecoveryHumanPhoto.IProjection, IAutoMovieRecoveryError, AutoMovieRecoveryHumanPhoto.IProjection | null> {
  const errors: IAutoMovieRecoveryError[] = [];
  function tell(path: string, reason: string): void {
    errors.push(recoveryFinding(path, "refused", reason));
  }
  const { width, height, pose, mask } = view;
  const size: number = width * height;
  const chart: ReturnType<typeof preparePhotoChart> = preparePhotoChart(view);
  if (!chart.success) errors.push(...chart.errors);
  if (chart.value === null) return { success: false, value: null, errors };
  const problem: string | null = checkPhotoRotation(pose.rotation);
  if (problem) {
    tell("$input.view.pose.rotation", problem);
    return { success: false, value: null, errors };
  }
  if (
    pose.translation[0] > -Infinity &&
    pose.translation[0] < Infinity &&
    pose.translation[1] > -Infinity &&
    pose.translation[1] < Infinity &&
    pose.translation[2] > -Infinity &&
    pose.translation[2] < Infinity
  ) {
    // Finite camera translation.
  } else {
    tell(
      "$input.view.pose.translation",
      "The camera translation must be finite.",
    );
    return { success: false, value: null, errors };
  }
  const lens: IRecoveryPhotoLens = {
    matrix: chart.value.matrix,
    distortion: null,
  };
  const sites = new Map<string, AutoMovieRecoveryHumanPhoto.IProjectedSite>();
  let squared: number = 0;
  for (const [id, observed] of view.visible) {
    const [x, y] = observed.pixel;
    const confidence: number | null = observed.confidence;
    // Pixel centres are integral. The top-left pixel starts at (-0.5,-0.5).
    if (
      id.trim().length > 0 &&
      x >= -0.5 &&
      x < width - 0.5 &&
      y >= -0.5 &&
      y < height - 0.5 &&
      (confidence === null || (confidence >= 0 && confidence <= 1))
    ) {
      // Valid observed site.
    } else {
      tell(
        "$input.view.visible",
        `Check the name, corrected pixel and optional detector score of the site "${id}".`,
      );
      continue;
    }
    const point = candidate.visible.get(id);
    if (!point) {
      tell(
        "$input.candidate.visible",
        `The candidate does not show the observed site "${id}".`,
      );
      continue;
    }
    const position: AutoMovieVector3Tuple = transformRecoveryMapPoint(
      pose,
      point,
    ).camera;
    // Positive finite depth and representable camera coordinates.
    if (
      position[2] > 0 &&
      position[2] < Infinity &&
      position[0] > -Infinity &&
      position[0] < Infinity &&
      position[1] > -Infinity &&
      position[1] < Infinity
    ) {
      // Valid camera-frame position.
    } else {
      tell(
        "$input.candidate.visible",
        `The site "${id}" has no finite positive camera depth.`,
      );
      continue;
    }
    const pixel: AutoMovieVector2Tuple = sampleRecoveryPhotoLens(
      position[0] / position[2],
      position[1] / position[2],
      lens,
    ).pixel;
    if (
      pixel[0] >= -0.5 &&
      pixel[0] < width - 0.5 &&
      pixel[1] >= -0.5 &&
      pixel[1] < height - 0.5
    ) {
      // Projected pixel lies within the image extent.
    } else {
      tell(
        "$input.candidate.visible",
        `The projection of the site "${id}" left the image.`,
      );
    }
    const errorPx: number = AutoMovieGeometryMath.hypot(
      pixel[0] - x,
      pixel[1] - y,
    );
    if (
      pixel[0] > -Infinity &&
      pixel[0] < Infinity &&
      pixel[1] > -Infinity &&
      pixel[1] < Infinity &&
      errorPx >= 0 &&
      errorPx < Infinity
    ) {
      squared += errorPx * errorPx;
      sites.set(id, { pixel, errorPx, confidence });
    }
  }
  let validPixels: number = 0;
  let union: number = 0;
  let intersection: number = 0;
  if (mask) {
    const projected: Uint8Array | undefined = candidate.mask;
    if (mask.length !== size || projected?.length !== size)
      tell("$input.mask", "Use two complete silhouettes on the same pixel grid.");
    else if (
      mask.some((seen: number): boolean => seen > 1 && seen !== 255) ||
      projected.some((
      label: number,
    ): boolean => label > 1)
    )
      tell("$input.mask", "Only the observed silhouette can exclude pixels.");
    else
      for (let i: number = 0; i < size; ++i) {
        const seen: number = mask[i]!;
        const predicted: number = projected[i]!;
        if (seen === 255) continue;
        ++validPixels;
        if (seen || predicted) ++union;
        if (seen && predicted) ++intersection;
      }
  }
  const value: AutoMovieRecoveryHumanPhoto.IProjection = {
    sites,
    rmsPx: sites.size ? Math.sqrt(squared / sites.size) : null,
    validPixels,
    union,
    intersection,
    iou: union ? intersection / union : null,
  };
  return errors.length === 0
    ? { success: true, value }
    : { success: false, value, errors };
}

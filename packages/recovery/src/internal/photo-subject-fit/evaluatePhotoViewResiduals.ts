import type { AutoMovieVector2Tuple } from "@automovie/interface";

import type { IPhotoSubjectModel } from "../../photo/IPhotoSubjectModel";
import type { IPhotoSubjectView } from "../../photo/IPhotoSubjectView";
import type { IPhotoFitProblem } from "./IPhotoFitProblem";
import { listPhotoMeshEdges } from "./listPhotoMeshEdges";
import { measurePhotoOutline } from "./measurePhotoOutline";
import { projectPhotoSubject } from "./projectPhotoSubject";

/**
 * Evaluate only one photo view's residual slice (landmarks and outline) for a
 * fixed shape and perturbed camera.
 *
 * Returns `null` when any point falls behind the camera or yields a non-finite
 * residual, matching the failure semantics of `evaluatePhotoFit`.
 */
export function evaluatePhotoViewResiduals(
  problem: IPhotoFitProblem,
  viewIndex: number,
  camera: IPhotoSubjectView.ICamera,
  shape: IPhotoSubjectModel.IShape,
): number[] | null {
  const view: IPhotoSubjectView = problem.views[viewIndex]!;
  const residuals: number[] = [];
  for (const { name, pixel, deviationPx } of view.landmarks ?? []) {
    const landmark: readonly [number, number, number] | undefined =
      shape.landmarks.get(name);
    if (landmark === undefined) return null;
    const place: AutoMovieVector2Tuple | null = projectPhotoSubject(
      camera,
      landmark,
    );
    if (place === null) return null;
    const rx: number = (place[0] - pixel[0]) / deviationPx;
    const ry: number = (place[1] - pixel[1]) / deviationPx;
    // Detect division overflow in normalized pixel residuals.
    if (Math.abs(rx) < Infinity && Math.abs(ry) < Infinity) {
      residuals.push(rx, ry);
    } else {
      return null;
    }
  }
  if (view.outline) {
    const { surface } = shape;
    const gaps: number[] | null = surface
      ? measurePhotoOutline(
          camera,
          surface,
          problem.topologies.find(({ indices }): boolean => indices === surface.indices)?.edges ??
            listPhotoMeshEdges(surface.indices),
          view.outline.points,
        )
      : null;
    if (gaps === null) return null;
    const invDev: number = 1 / view.outline.deviationPx;
    for (let i: number = 0; i < gaps.length; i++) {
      const r: number = gaps[i]! * invDev;
      // Detect division overflow in normalized outline residuals.
      if (Math.abs(r) < Infinity) {
        residuals.push(r);
      } else {
        return null;
      }
    }
  }
  return residuals;
}

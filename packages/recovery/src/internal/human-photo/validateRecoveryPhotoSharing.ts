import type {
  IAutoMovieRecoveryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseRecoveryAdmission } from "../operation-results/refuseRecoveryAdmission";
import type { IRecoveryPhotoSharingSpec } from "./IRecoveryPhotoSharingSpec";

/**
 * Validate canonical `(P, F, U)` parameter sharing invariants before building
 * multi-frame or multi-view photo recovery residuals.
 *
 * Ported from google/GNM commit 786bc242b0c3 (Apache-2.0),
 * `gnm/prediction/fitter/parameters.py:34-490` and `camera.py:55-90`:
 * - Identity parameters are person-shared `(P, 1, 1)` (view- and frame-invariant).
 * - Pose/expression parameters are frame-shared `(P, F, 1)` (view-invariant).
 * - Camera extrinsics/intrinsics are person-invariant `(1, 1 | F, U)` (distinct per view).
 */
export function validateRecoveryPhotoSharing(
  spec: IRecoveryPhotoSharingSpec,
): IAutoMovieResult<IRecoveryPhotoSharingSpec, IAutoMovieRecoveryError.IAdmission, null> {
  const errors: IAutoMovieRecoveryError.IAdmission[] = [];
  function reject(path: string, value: unknown, expected: string, reason: string): void {
    errors.push(
      refuseRecoveryAdmission(
        path,
        value,
        expected,
        reason,
        "Align the multi-view parameter sharing axes to (P, 1, 1) for identity, (P, F, 1) for frame pose, and (1, 1 | F, U) for cameras.",
      ).errors[0]!,
    );
  }
  const { persons, frames, views, identityAxes, frameAxes, cameraAxes } = spec;
  if (!Number.isSafeInteger(persons) || persons < 1)
    reject("$input.persons", persons, "A positive integer person count P.", "Person count P must be at least 1.");
  if (!Number.isSafeInteger(frames) || frames < 1)
    reject("$input.frames", frames, "A positive integer frame count F.", "Frame count F must be at least 1.");
  if (!Number.isSafeInteger(views) || views < 1)
    reject("$input.views", views, "A positive integer view count U.", "View count U must be at least 1.");
  if (errors.length > 0) return { success: false, value: null, errors };

  if (identityAxes[0] !== persons || identityAxes[1] !== 1 || identityAxes[2] !== 1)
    reject(
      "$input.identityAxes",
      identityAxes,
      `[${persons}, 1, 1]`,
      "Identity parameters must be shared across all frames and views (P, 1, 1).",
    );
  if (frameAxes[0] !== persons || frameAxes[1] !== frames || frameAxes[2] !== 1)
    reject(
      "$input.frameAxes",
      frameAxes,
      `[${persons}, ${frames}, 1]`,
      "Frame pose and expression parameters must be shared across simultaneous views (P, F, 1).",
    );
  if (
    cameraAxes[0] !== 1 ||
    (cameraAxes[1] !== 1 && cameraAxes[1] !== frames) ||
    cameraAxes[2] !== views
  )
    reject(
      "$input.cameraAxes",
      cameraAxes,
      `[1, 1 | ${frames}, ${views}]`,
      "Camera parameters must be person-invariant and unshared across views (1, 1 | F, U).",
    );

  return errors.length > 0
    ? { success: false, value: null, errors }
    : { success: true, value: spec };
}

import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector2Tuple } from "@automovie/interface";

import { log1pRecovery } from "../least-squares/log1pRecovery";
import { RecoverySolverRefusal } from "../operation-results/RecoverySolverRefusal";
import type { IRecoveryPhotoBoard } from "./IRecoveryPhotoBoard";
import type { IRecoveryPhotoBoardBudget } from "./IRecoveryPhotoBoardBudget";
import type { IRecoveryPhotoCalibrationPolicy } from "./IRecoveryPhotoCalibrationPolicy";
import type { IRecoveryPhotoCorner } from "./IRecoveryPhotoCorner";
import type { IRecoveryPhotoLens } from "./IRecoveryPhotoLens";
import type { IRecoveryPhotoLensModel } from "./IRecoveryPhotoLensModel";
import { fitRecoveryPhotoChart } from "./fitRecoveryPhotoChart";

/**
 * Finds the focal length with which a bent picture shows plane boards.
 *
 * Without its distortion a picture of a plane board is a homography of the
 * board. A wrong focal length leaves the board bent. The search runs over the
 * angle at which the lens sees the corner farthest from the centre, in steps of
 * 5 degrees up to 85, and then by Brent's method around the best step. The
 * calibration refines the result with all other parameters, so the search ends
 * at a tenth of a degree. The principal point starts at the centre and the
 * coefficients at zero.
 */
export function seedRecoveryPhotoFocal(
  boards: readonly IRecoveryPhotoBoard[],
  width: number,
  height: number,
  model: IRecoveryPhotoLensModel,
  policy: IRecoveryPhotoCalibrationPolicy,
  budget: IRecoveryPhotoBoardBudget,
): IRecoveryPhotoLens {
  const cx: number = (width - 1) / 2;
  const cy: number = (height - 1) / 2;
  const zeros: number[] = model.coefficients.map((): number => 0);
  const farthest: number = Math.max(
    ...boards.flatMap(({ anchors }: IRecoveryPhotoBoard): number[] =>
      anchors.map(({ pixel }: IRecoveryPhotoCorner): number =>
        AutoMovieGeometryMath.hypot(pixel[0] - cx, pixel[1] - cy),
      ),
    ),
  );
  function lensAt(degrees: number): IRecoveryPhotoLens {
    const image: AutoMovieVector2Tuple = [0, 0];
    model.distort(
      AutoMovieGeometryMath.tan((degrees * Math.PI) / 180),
      0,
      zeros,
      image,
    );
    const focal: number = farthest / Math.abs(image[0]);
    return {
      matrix: [focal, 0, cx, 0, focal, cy, 0, 0, 1],
      model: policy.model,
      distortion: zeros,
    };
  }
  /** Robust sum of the errors in measured pixels of one homography for every board. */
  function bend(degrees: number): number {
    const lens: IRecoveryPhotoLens = lensAt(degrees);
    let sum: number = 0;
    for (const { anchors } of boards) {
      const chart: ReturnType<typeof fitRecoveryPhotoChart> = fitRecoveryPhotoChart(
        anchors,
        policy,
        budget,
        lens,
      );
      const errors: readonly number[] | undefined = chart?.fit(
        anchors.map((_: IRecoveryPhotoCorner, k: number): number => k),
      )?.errors;
      if (errors === undefined) return Infinity;
      for (const error of errors) {
        const residual = error / policy.supportPx;
        sum += log1pRecovery(residual * residual);
      }
    }
    return sum;
  }
  let best: number = 5;
  let least: number = Infinity;
  for (let degrees: number = 5; degrees <= 85; degrees += 5) {
    const value: number = bend(degrees);
    if (value < least) {
      best = degrees;
      least = value;
    }
  }
  if (least === Infinity)
    throw new RecoverySolverRefusal("singular", "photo-board: no focal length shows the boards as planes");
  return lensAt(
    AutoMovieGeometryMath.bracketedMinimum(
      bend,
      Math.max(best - 5, 0.1),
      Math.min(best + 5, 89),
      // The low lies within twice this width.
      0.05,
    ).at,
  );
}

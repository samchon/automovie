import type { AutoMovieVector2Tuple } from "@automovie/interface";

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
 * 5 degrees up to 85, and then by golden section around the best step. The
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
      anchors.map(({ pixel }: IRecoveryPhotoCorner): number => Math.hypot(pixel[0] - cx, pixel[1] - cy)),
    ),
  );
  function lensAt(degrees: number): IRecoveryPhotoLens {
    const image: AutoMovieVector2Tuple = [0, 0];
    model.distort(Math.tan((degrees * Math.PI) / 180), 0, zeros, image);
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
      for (const error of errors)
        sum +=
        Math.log1p((error / policy.supportPx) ** 2);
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
  const golden: number = (Math.sqrt(5) - 1) / 2;
  let low: number = Math.max(best - 5, 0.1);
  let high: number = Math.min(best + 5, 89);
  let inner: number = high - golden * (high - low);
  let outer: number = low + golden * (high - low);
  let atInner: number = bend(inner);
  let atOuter: number = bend(outer);
  while (high - low > 0.1)
    if (atInner <= atOuter) {
      [high, outer, atOuter] = [outer, inner, atInner];
      inner = high - golden * (high - low);
      atInner = bend(inner);
    } else {
      [low, inner, atInner] = [inner, outer, atOuter];
      outer = low + golden * (high - low);
      atOuter = bend(outer);
    }
  return lensAt(atInner <= atOuter ? inner : outer);
}

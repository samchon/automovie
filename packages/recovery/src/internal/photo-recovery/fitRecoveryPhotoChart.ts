import type { AutoMovieVector2Tuple } from "@automovie/interface";

import { fitRecoveryHomography } from "../image-calibration/fitRecoveryHomography";
import type { IRecoveryPhotoBoardBudget } from "./IRecoveryPhotoBoardBudget";
import type { IRecoveryPhotoCalibrationPolicy } from "./IRecoveryPhotoCalibrationPolicy";
import type { IRecoveryPhotoCorner } from "./IRecoveryPhotoCorner";
import type { IRecoveryPhotoLens } from "./IRecoveryPhotoLens";
import { prepareRecoveryPhotoCorrection } from "./prepareRecoveryPhotoCorrection";
import { sampleRecoveryPhotoLens } from "./sampleRecoveryPhotoLens";

/** Homographies from the board to a straight picture, with their errors in measured pixels. */
export interface IRecoveryPhotoChart {
  /** Fit the corners with the given indices and measure all of them. */
  fit(indices: readonly number[]): { homography: readonly number[]; errors: readonly number[] } | null;
}

/**
 * Prepares the plane fits of one board view.
 *
 * Without a lens the measured pixels are the straight picture. With one, the
 * pixels are corrected first and every error is measured after the lens has
 * been applied again, so that a support radius means the same pixels in both.
 *
 * @returns The fits, or null when the lens has no inverse at a corner.
 */
export function fitRecoveryPhotoChart(
  corners: readonly IRecoveryPhotoCorner[],
  policy: IRecoveryPhotoCalibrationPolicy,
  budget: IRecoveryPhotoBoardBudget,
  lens?: IRecoveryPhotoLens,
): IRecoveryPhotoChart | null {
  let pixels: readonly Readonly<AutoMovieVector2Tuple>[] = corners.map(
    ({ pixel }: IRecoveryPhotoCorner): Readonly<AutoMovieVector2Tuple> => pixel,
  );
  if (lens !== undefined) {
    // Rays up to 89.9 degrees from the axis.
    const correct: ReturnType<typeof prepareRecoveryPhotoCorrection> = prepareRecoveryPhotoCorrection(
      lens,
      Math.tan((89.9 * Math.PI) / 180),
      policy.supportPx,
      budget.maxRefinementIterations,
    );
    const straight: (AutoMovieVector2Tuple | null)[] = pixels.map(
      (pixel: Readonly<AutoMovieVector2Tuple>): AutoMovieVector2Tuple | null => correct?.(pixel) ?? null,
    );
    if (straight.some((pixel: AutoMovieVector2Tuple | null): boolean => pixel === null)) return null;
    pixels = straight as AutoMovieVector2Tuple[];
  }
  function predict(h: readonly number[], [x, y]: Readonly<AutoMovieVector2Tuple>): AutoMovieVector2Tuple | null {
    const w: number = h[6]! * x + h[7]! * y + h[8]!;
    if (w === 0) return null;
    const px: number = (h[0]! * x + h[1]! * y + h[2]!) / w;
    const py: number = (h[3]! * x + h[4]! * y + h[5]!) / w;
    if (lens === undefined) return [px, py];
    const k: readonly number[] = lens.matrix;
    const v: number = (py - k[5]!) / k[4]!;
    return sampleRecoveryPhotoLens((px - k[2]! - k[1]! * v) / k[0]!, v, lens).pixel;
  }
  return {
    fit(indices: readonly number[]) {
      const result: ReturnType<typeof fitRecoveryHomography> = fitRecoveryHomography(
        indices.map((k: number) => corners[k]!.site),
        indices.map((k: number) => pixels[k]!),
        policy.minimumRatio,
        budget.maxSingularSweeps,
      );
      if (!result.success) return null;
      const homography: readonly number[] = result.value.matrix;
      return {
        homography,
        errors: corners.map(({ site, pixel }: IRecoveryPhotoCorner): number => {
          const image: AutoMovieVector2Tuple | null = predict(homography, site);
          return image === null ? Infinity : Math.hypot(image[0] - pixel[0], image[1] - pixel[1]);
        }),
      };
    },
  };
}

import type {
  AutoMovieVector2Tuple,
  IAutoMovieRecoveryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieRecoveryPhotoCalibration as Calibration } from "../../photo/AutoMovieRecoveryPhotoCalibration";
import { recoveryFinding } from "../operation-results/recoveryFinding";
import { calibrateRecoveryPhotoBoards } from "./calibrateRecoveryPhotoBoards";
import { prepareRecoveryPhotoCorrection } from "./prepareRecoveryPhotoCorrection";
import { sampleRecoveryPhotoLens } from "./sampleRecoveryPhotoLens";

export function preparePhotoCalibration(
  input: Calibration.IInput,
): IAutoMovieResult<Calibration.IPrepared, IAutoMovieRecoveryError, null> {
  function refuse(
    path: string,
    reason: string,
  ): IAutoMovieResult.IFailure<null, IAutoMovieRecoveryError.IDiagnostic> {
    return {
      success: false,
      value: null,
      errors: [recoveryFinding(path, "refused", reason)],
    };
  }
  const { mode, width, height, boards, policy, budget, tolerancePx, maxIterations } = input;
  if (!mode.trim() || !Number.isSafeInteger(width * height))
    return refuse("$input.mode", "Identify a capture mode and representable pixel grid.");
  if (
    tolerancePx <= 0 ||
    !Number.isSafeInteger(maxIterations) ||
    maxIterations <= 0
  )
    return refuse("$input", "Specify a positive finite inversion tolerance and a positive integer iteration limit.");
  const result: ReturnType<typeof calibrateRecoveryPhotoBoards> =
    calibrateRecoveryPhotoBoards(boards, width, height, policy, budget);
  if (!result.success) return result;
  const { radius } = result.value;
  const fitted: Calibration.IEvidence["lens"] = result.value.lens;
  const lens: Calibration.IEvidence["lens"] = {
    ...fitted,
    matrix: [...fitted.matrix],
    distortion: fitted.distortion === null ? null : [...fitted.distortion],
  };
  const invert: ReturnType<typeof prepareRecoveryPhotoCorrection> =
    prepareRecoveryPhotoCorrection(lens, radius, tolerancePx, maxIterations);
  if (!invert)
    return refuse("$input.boards", "The fitted lens has no certified inverse on the observed disk.");
  const k: readonly number[] = lens.matrix;
  function inside([x, y]: Readonly<AutoMovieVector2Tuple>): boolean {
    return x >= -0.5 && x < width - 0.5 && y >= -0.5 && y < height - 0.5;
  }
  function matches(capture: Calibration.ICapture): boolean {
    return capture.mode === mode &&
      capture.width === width &&
      capture.height === height;
  }
  return {
    success: true,
    value: {
      mode, width, height, evidence: result.value,
      camera: {
        type: "pinhole", calibration: "supplied-intrinsics", distortion: "caller-corrected",
        focalPx: [k[0]!, k[4]!], principalPointPx: [k[2]!, k[5]!], skewPx: k[1]!, uncertaintyPx: null,
      },
      correct(capture, pixel) {
        if (!matches(capture))
          return refuse("$input.capture", "Use the calibrated capture mode and original grid.");
        if (!inside(pixel))
          return refuse("$input.pixel", "The original site is outside the capture.");
        const corrected: AutoMovieVector2Tuple | null = invert(pixel);
        if (!corrected)
          return refuse("$input.pixel", "The lens inverse is unverified at this site.");
        if (!inside(corrected))
          return refuse("$input.pixel", "The corrected site falls outside the output crop.");
        return { success: true, value: corrected };
      },
      mask(capture, labels) {
        if (!matches(capture))
          return refuse("$input.capture", "Use the calibrated capture mode and original grid.");
        if (
          labels.length !== width * height || !labels.every((
          n: number,
        ): boolean => n <= 1 || n === 255)
        )
          return refuse("$input.labels", "Supply one background, foreground or excluded label per source pixel.");
        const output: Uint8Array = new Uint8Array(labels.length).fill(255);
        const scratch: ReturnType<typeof sampleRecoveryPhotoLens> = sampleRecoveryPhotoLens(0, 0, lens);
        // Pull each corrected centre back to a source cell. Nearest-neighbour
        // sampling preserves discrete exclusions and never blends them into hair.
        for (let row: number = 0; row < height; ++row) {
          const y: number = (row - k[5]!) / k[4]!;
          const origin: number = k[2]! + k[1]! * y;
          for (let column: number = 0; column < width; ++column) {
            const x: number = (column - origin) / k[0]!;
            if (!(Math.hypot(x, y) <= radius)) continue;
            const { pixel } = sampleRecoveryPhotoLens(x, y, lens, scratch);
            if (inside(pixel))
              output[row * width + column] = labels[Math.round(pixel[1]) * width + Math.round(pixel[0])]!;
          }
        }
        return { success: true, value: output };
      },
    },
  };
}

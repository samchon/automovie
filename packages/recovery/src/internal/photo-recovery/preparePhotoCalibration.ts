import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieVector2Tuple,
  IAutoMovieResult,
} from "@automovie/interface";
import type { IAutoMovieRecoveryError } from "../contracts";

import type { AutoMovieRecoveryPhotoCalibration } from "../../photo/AutoMovieRecoveryPhotoCalibration";
import { recoveryFinding } from "../operation-results/recoveryFinding";
import type { IRecoverySettingRule } from "../operation-settings/IRecoverySettingRule";
import { settleRecoverySettings } from "../operation-settings/settleRecoverySettings";
import { calibrateRecoveryPhotoBoards } from "./calibrateRecoveryPhotoBoards";
import { prepareRecoveryPhotoCorrection } from "./prepareRecoveryPhotoCorrection";
import { sampleRecoveryPhotoLens } from "./sampleRecoveryPhotoLens";

/** The error of an inverse stays a hundred times below the pixel that a site is marked in. */
const INVERSE = {
  tolerancePx: { above: 0, below: Infinity, assumed: 0.01 },
  maxIterations: { whole: true, least: 1, assumed: 128 },
} as const satisfies Readonly<Record<string, IRecoverySettingRule>>;

/**
 * Fit the lens and prepare its inverse.
 *
 * A lens whose inverse is not certified still comes back with that finding. It
 * then corrects no site, and its mask excludes every pixel. A tolerance or
 * iteration limit without a meaning is assumed and named.
 */
export function preparePhotoCalibration(
  input: AutoMovieRecoveryPhotoCalibration.IInput,
): IAutoMovieResult<AutoMovieRecoveryPhotoCalibration.IPrepared, IAutoMovieRecoveryError, AutoMovieRecoveryPhotoCalibration.IPrepared | null> {
  const errors: IAutoMovieRecoveryError[] = [];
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
  const { mode, width, height, boards, policy, budget, tolerancePx, maxIterations } = settleRecoverySettings(
    input,
    "$input",
    ["tolerancePx", "maxIterations"],
    errors,
    INVERSE,
  );
  if (!Number.isSafeInteger(width * height))
    return refuse("$input.width", "Use a representable pixel grid.");
  if (!mode.trim())
    errors.push(...refuse("$input.mode", "Identify the capture mode.").errors);
  const result: ReturnType<typeof calibrateRecoveryPhotoBoards> =
    calibrateRecoveryPhotoBoards(boards, width, height, policy, budget);
  if (!result.success) errors.push(...result.errors);
  if (result.value === null) return { success: false, value: null, errors };
  const evidence: AutoMovieRecoveryPhotoCalibration.IEvidence = result.value;
  const { radius } = evidence;
  const fitted: AutoMovieRecoveryPhotoCalibration.IEvidence["lens"] = evidence.lens;
  const lens: AutoMovieRecoveryPhotoCalibration.IEvidence["lens"] = {
    ...fitted,
    matrix: [...fitted.matrix],
    distortion: fitted.distortion === null ? null : [...fitted.distortion],
  };
  const invert: ReturnType<typeof prepareRecoveryPhotoCorrection> =
    prepareRecoveryPhotoCorrection(lens, radius, tolerancePx, maxIterations);
  if (!invert)
    errors.push(...refuse("$input.boards", "The fitted lens has no certified inverse on the observed disk.").errors);
  const k: readonly number[] = lens.matrix;
  function inside([x, y]: Readonly<AutoMovieVector2Tuple>): boolean {
    return x >= -0.5 && x < width - 0.5 && y >= -0.5 && y < height - 0.5;
  }
  function matches(capture: AutoMovieRecoveryPhotoCalibration.ICapture): boolean {
    return capture.mode === mode &&
      capture.width === width &&
      capture.height === height;
  }
  const value: AutoMovieRecoveryPhotoCalibration.IPrepared = {
    mode, width, height, evidence,
    camera: {
      type: "pinhole", calibration: "supplied-intrinsics", distortion: "caller-corrected",
      focalPx: [k[0]!, k[4]!], principalPointPx: [k[2]!, k[5]!], skewPx: k[1]!, uncertaintyPx: null,
    },
    correct(capture, pixel) {
      if (!matches(capture))
        return refuse("$input.capture", "Use the calibrated capture mode and original grid.");
      if (!inside(pixel))
        return refuse("$input.pixel", "The original site is outside the capture.");
      const corrected: AutoMovieVector2Tuple | null = invert && invert(pixel);
      if (!corrected)
        return refuse("$input.pixel", "The lens inverse is unverified at this site.");
      if (!inside(corrected))
        return refuse("$input.pixel", "The corrected site falls outside the output crop.");
      return { success: true, value: corrected };
    },
    mask(capture, labels) {
      if (!matches(capture))
        return refuse("$input.capture", "Use the calibrated capture mode and original grid.");
      if (labels.length !== width * height)
        return refuse("$input.labels", "Supply one label per source pixel.");
      const output: Uint8Array = new Uint8Array(labels.length).fill(255);
      const scratch: ReturnType<typeof sampleRecoveryPhotoLens> = sampleRecoveryPhotoLens(0, 0, lens);
      // Pull each corrected centre back to a source cell. Nearest-neighbour
      // sampling preserves discrete exclusions and never blends them into hair.
      for (let row: number = 0; invert && row < height; ++row) {
        const y: number = (row - k[5]!) / k[4]!;
        const origin: number = k[2]! + k[1]! * y;
        for (let column: number = 0; column < width; ++column) {
          const x: number = (column - origin) / k[0]!;
          if (AutoMovieGeometryMath.hypot(x, y) > radius) continue;
          const { pixel } = sampleRecoveryPhotoLens(x, y, lens, scratch);
          if (!inside(pixel)) continue;
          const label: number = labels[Math.round(pixel[1]) * width + Math.round(pixel[0])]!;
          // An unknown label says nothing about its pixel.
          output[row * width + column] = label <= 1 ? label : 255;
        }
      }
      return labels.every((label: number): boolean => label <= 1 || label === 255)
        ? { success: true, value: output }
        : { ...refuse("$input.labels", "Label each pixel as background 0, foreground 1 or excluded 255."), value: output };
    },
  };
  return errors.length === 0
    ? { success: true, value }
    : { success: false, value, errors };
}

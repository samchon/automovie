import type {
  AutoMovieVector3Tuple,
  IAutoMovieRecoveryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieRecoveryPhotoCalibration as Calibration } from "../../photo/AutoMovieRecoveryPhotoCalibration";
import { transformRecoveryMapPoint } from "../camera-calibration/transformRecoveryMapPoint";
import { recoveryFinding } from "../operation-results/recoveryFinding";
import { preparePhotoChart } from "./preparePhotoChart";
import { sampleRecoveryPhotoLens } from "./sampleRecoveryPhotoLens";
import { seedRecoveryPhotoCamera } from "./seedRecoveryPhotoCamera";

export function locatePhotoCamera(
  input: Calibration.ILocation,
): IAutoMovieResult<Calibration.ISeed, IAutoMovieRecoveryError, null> {
  const { view, rotation, anchors, suppliedDistance, validation, minimumRatio, tolerancePx, budget } = input;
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
  const chart: ReturnType<typeof preparePhotoChart> = preparePhotoChart(view);
  if (!chart.success) return chart;
  for (const [i, { pixel: [x, y] }] of [...anchors, validation].entries())
    if (
      x < -0.5 ||
      x >= view.width - 0.5 ||
      y < -0.5 ||
      y >= view.height - 0.5
    )
      return refuse(i === 2 ? "$input.validation.pixel" : `$input.anchors[${i}].pixel`,
        "Use a pixel inside this corrected view.");
  const [p, q] = anchors;
  const baseline: number[] = q.site.map(
    (v: number, i: number): number => v - p.site[i]!,
  );
  const length: number = Math.hypot(...baseline);
  // Detects arithmetic overflow in anchor baseline length.
  if (length <= 0 || length === Infinity)
    return refuse("$input.anchors", "Use two distinct anchors with finite separation.");
  if (suppliedDistance) {
    const { distanceM, uncertaintyM, revision } = suppliedDistance;
    if (!revision.trim() || distanceM <= 0 ||
      (uncertaintyM !== null &&
        (uncertaintyM < 0 ||
        uncertaintyM >= distanceM)) ||
      Math.abs(distanceM - length) > (uncertaintyM ?? 0))
      return refuse("$input.suppliedDistance", "Check the measurement revision, distance and error bound against the anchor sites.");
  }
  // Normalize before the cross product to preserve arbitrary relative units.
  const other: number[] = validation.site.map(
    (v: number, i: number): number => v - p.site[i]!,
  );
  const radius: number = Math.hypot(...other);
  const [a, b, c] = baseline.map((v: number): number => v / length);
  const [d, e, f] = other.map((v: number): number => v / radius);
  const sine: number = Math.hypot(b * f - c * e, c * d - a * f, a * e - b * d);
  // For two unit columns the Gram eigenvalues are 1 ± |cos(angle)|.
  // Express their singular ratio without subtracting nearly equal values.
  const ratio: number = sine / (1 + Math.abs(a * d + b * e + c * f));
  if (ratio < minimumRatio || ratio <= 0)
    return refuse("$input.validation.site", "Use an independent site away from the anchor line.");
  const seed: ReturnType<typeof seedRecoveryPhotoCamera> = seedRecoveryPhotoCamera(
    chart.value,
    rotation,
    anchors,
    suppliedDistance?.type ?? "relative",
    minimumRatio,
    tolerancePx,
    budget,
  );
  if (!seed.success) return seed;
  const { pose, designRatio, maximumErrorPx } = seed.value;
  const position: AutoMovieVector3Tuple = transformRecoveryMapPoint(
    pose,
    validation.site,
  ).camera;
  // Detects arithmetic overflow in the camera-frame point transform.
  if (
    position[2] <= 0 ||
    position.some((v: number): boolean => Math.abs(v) === Infinity)
  )
    return refuse("$input.validation", "Check the depth of the independent site.");
  const [x, y] = sampleRecoveryPhotoLens(
    position[0] / position[2],
    position[1] / position[2],
    {
      matrix: chart.value.matrix,
      distortion: null,
    },
  ).pixel;
  const validationErrorPx: number = Math.hypot(
    x - validation.pixel[0],
    y - validation.pixel[1],
  );
  // Detects arithmetic overflow in the reprojection error.
  if (validationErrorPx > tolerancePx || validationErrorPx === Infinity)
    return refuse("$input.validation", "The orientation and translation miss the independent site.");
  return {
    success: true,
    value: {
      pose,
      designRatio,
      maximumErrorPx,
      validationErrorPx,
      rotationSource: "supplied",
      sensorUncertaintyPx: view.camera.uncertaintyPx,
      suppliedDistance: suppliedDistance && { ...suppliedDistance },
    },
  };
}

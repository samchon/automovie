import { AutoMovieGeometryMatrix3 } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryMapPose,
  IAutoMovieRecoveryResectionDesign,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieRecoveryPhotoCalibration as Calibration } from "../../photo/AutoMovieRecoveryPhotoCalibration";
import { transformRecoveryMapPoint } from "../camera-calibration/transformRecoveryMapPoint";
import { createRecoveryPixelRay } from "../camera-pose-estimation/createRecoveryPixelRay";
import { solveRecoveryPointPose } from "../camera-pose-estimation/solveRecoveryPointPose";
import { readRecoverySolverRefusal } from "../operation-results/readRecoverySolverRefusal";
import type { RecoverySolverRefusal } from "../operation-results/RecoverySolverRefusal";
import { recoveryFinding } from "../operation-results/recoveryFinding";
import { undecidedRecoveryFinding } from "../operation-results/undecidedRecoveryFinding";
import type { IRecoveryPhotoPoseFit } from "./IRecoveryPhotoPoseFit";
import type { IRecoveryPhotoPoseProblem } from "./IRecoveryPhotoPoseProblem";
import { checkPhotoRotation } from "./checkPhotoRotation";
import { measureRecoveryPhotoScale } from "./measureRecoveryPhotoScale";
import { preparePhotoChart } from "./preparePhotoChart";
import { refineRecoveryPhotoPose } from "./refineRecoveryPhotoPose";
import { sampleRecoveryPhotoLens } from "./sampleRecoveryPhotoLens";
import { startRecoveryPhotoTranslation } from "./startRecoveryPhotoTranslation";

/**
 * Place a camera from known points.
 *
 * With an orientation the first shift is a linear solution. Without one every
 * pose that the points allow is a start. Each start is refined on the pixels,
 * and those that meet the tolerance at the anchors and at the withheld points
 * remain, the closest first.
 *
 * The fit runs in units of the spread of the sites about their middle, so sites
 * in any unit and at any distance from the origin are placed alike.
 */
export function locatePhotoCamera(
  input: Calibration.ILocation,
): IAutoMovieResult<Calibration.ISeed, IAutoMovieRecoveryError, null> {
  const { view, anchors, minimumRatio, tolerancePx, budget } = input;
  const rotation: readonly number[] | null = input.rotation ?? null;
  const looseness: number | null = input.rotationUncertaintyRadians ?? null;
  const validation: readonly Calibration.IAnchor[] = input.validation ?? [];
  const maxIterations: number = budget.maxRefinementIterations ?? Infinity;
  function refuse(
    path: string,
    reason: string,
  ): IAutoMovieResult.IFailure<null, IAutoMovieRecoveryError.IDiagnostic> {
    return { success: false, value: null, errors: [recoveryFinding(path, "refused", reason)] };
  }
  const chart: ReturnType<typeof preparePhotoChart> = preparePhotoChart(view);
  if (!chart.success) return chart;
  if (
    minimumRatio <= 0 || minimumRatio > 1 || tolerancePx < 0 || maxIterations < 1 ||
    !Number.isSafeInteger(budget.maxSingularSweeps) || budget.maxSingularSweeps < 1
  )
    return refuse("$input", "Check conditioning, pixel tolerance and the iteration limits.");
  if (rotation !== null) {
    const problem: string | null = checkPhotoRotation(rotation);
    if (problem !== null) return refuse("$input.rotation", problem);
  }
  if (looseness !== null && (looseness <= 0 || rotation === null))
    return refuse("$input.rotationUncertaintyRadians", "Give a positive uncertainty together with an orientation, or omit it.");
  const least: number = rotation === null ? 3 : 2;
  if (anchors.length < least)
    return refuse("$input.anchors", `Give at least ${least} anchors ${rotation === null ? "where the orientation is unknown" : "for a known orientation"}.`);
  for (const [name, list] of [["anchors", anchors], ["validation", validation]] as const)
    for (const [i, { pixel: [x, y], uncertaintyPx }] of list.entries()) {
      if (x < -0.5 || x >= view.width - 0.5 || y < -0.5 || y >= view.height - 0.5)
        return refuse(`$input.${name}[${i}].pixel`, "Use a pixel inside this corrected view.");
      if (uncertaintyPx !== undefined && uncertaintyPx <= 0)
        return refuse(`$input.${name}[${i}].uncertaintyPx`, "Use a positive standard deviation or omit it.");
    }

  // Residuals carry their own uncertainty once any of them has to be weighed against another.
  const weighed: boolean =
    looseness !== null || anchors.some(({ uncertaintyPx }: Calibration.IAnchor): boolean => uncertaintyPx !== undefined);
  const common: number | null = view.camera.uncertaintyPx;
  const weights: number[] = [];
  for (const [i, { uncertaintyPx }] of anchors.entries()) {
    const deviation: number | null = weighed ? (uncertaintyPx ?? common) : 1;
    if (deviation === null || deviation <= 0)
      return refuse(
        `$input.anchors[${i}].uncertaintyPx`,
        "State the pixel uncertainty of every anchor or of the view, so that the evidence can be weighed.",
      );
    weights.push(1 / deviation);
  }
  const variance: number | null = weighed ? 1 : common === null ? null : common * common;

  const count: number = anchors.length;
  const centre: AutoMovieVector3Tuple = [0, 1, 2].map((k: number): number =>
    anchors.reduce((sum: number, { site }: Calibration.IAnchor): number => sum + site[k]! / count, 0),
  ) as AutoMovieVector3Tuple;
  const unit: number = Math.max(
    ...anchors.map(({ site }: Calibration.IAnchor): number =>
      Math.max(...site.map((value: number, k: number): number => Math.abs(value - centre[k]!)))),
  );
  // Detects overflow of this code's own arithmetic.
  if (unit === Infinity) return refuse("$input.anchors", "Unrepresentable distance between the anchor sites.");
  if (unit === 0) return refuse("$input.anchors", "The anchor sites coincide.");
  function normalize({ site }: Calibration.IAnchor): AutoMovieVector3Tuple {
    return site.map((value: number, k: number): number => (value - centre[k]!) / unit) as AutoMovieVector3Tuple;
  }
  const points: AutoMovieVector3Tuple[] = anchors.map(normalize);
  const checks: AutoMovieVector3Tuple[] = validation.map(normalize);
  if (checks.length > 0 && measureSpread([...points, ...checks]) < minimumRatio)
    return refuse("$input.validation", "Use an independent site away from the anchor line.");

  const scale: ReturnType<typeof measureRecoveryPhotoScale> =
    measureRecoveryPhotoScale(input.distances ?? [], input.siteUnitM ?? null);
  if (!scale.success) return scale;

  const problem: IRecoveryPhotoPoseProblem = {
    points,
    pixels: anchors.map(({ pixel }: Calibration.IAnchor): Calibration.IAnchor["pixel"] => pixel),
    weights,
    intrinsic: chart.value.matrix,
    orientation: rotation === null ? null : { rotation, weight: looseness === null ? null : 1 / looseness },
    minimumRatio,
    maxSingularSweeps: budget.maxSingularSweeps,
    maxIterations,
  };
  const found: ICandidate[] = [];
  try {
    const rays: AutoMovieVector3Tuple[] = anchors.map(({ pixel }: Calibration.IAnchor): AutoMovieVector3Tuple =>
      createRecoveryPixelRay(chart.value.inverse, [pixel[0], pixel[1]]),
    );
    // The kernel treats directions at eight roundings of its size as null.
    const floor: number = Math.max(minimumRatio, 8 * Number.EPSILON * 3 * count);
    const starts: { pose: IAutoMovieRecoveryMapPose; designRatio: number }[] = [];
    if (rotation === null)
      starts.push(
        ...solveRecoveryPointPose(rays, points, floor, { ...budget, maxRefinementIterations: maxIterations }).map(
          ({ pose, designRatio }: IAutoMovieRecoveryResectionDesign.IMinimum) => ({ pose, designRatio }),
        ),
      );
    else {
      const { translation, designRatio } = startRecoveryPhotoTranslation(rotation, rays, points, weights, floor, budget);
      starts.push({ pose: { rotation: [...rotation], translation }, designRatio });
    }
    for (const { pose, designRatio } of starts) {
      const fit: IRecoveryPhotoPoseFit = refineRecoveryPhotoPose(pose, problem);
      const known: boolean = found.some((other: ICandidate): boolean =>
        Math.hypot(...other.fit.pose.rotation.map((value: number, i: number): number => value - fit.pose.rotation[i]!)) <= SAME_POSE);
      if (known) continue;
      found.push({
        fit,
        designRatio,
        checksPx: checks.map((point: AutoMovieVector3Tuple, i: number): number => miss(fit.pose, point, validation[i]!)),
      });
    }
  } catch (error: unknown) {
    const refusal: RecoverySolverRefusal | null = readRecoverySolverRefusal(error);
    if (refusal === null) throw error;
    return undecidedRecoveryFinding(
      "$input.anchors",
      { termination: refusal.termination },
      "The rays of the anchors determine the camera.",
      refusal.message,
      "Use anchors that are farther apart in the photo and not on one line, or raise the iteration limits.",
    );
  }
  function miss(pose: IAutoMovieRecoveryMapPose, point: AutoMovieVector3Tuple, { pixel }: Calibration.IAnchor): number {
    const at: AutoMovieVector3Tuple = transformRecoveryMapPoint(pose, point).camera;
    if (at[2] <= 0) return Infinity;
    const [x, y] = sampleRecoveryPhotoLens(at[0] / at[2], at[1] / at[2], { matrix: chart.value!.matrix, distortion: null }).pixel;
    return Math.hypot(x - pixel[0], y - pixel[1]);
  }

  const close: ICandidate[] = found
    .filter(({ fit }: ICandidate): boolean => Math.max(...fit.errorsPx) <= tolerancePx)
    .sort((a: ICandidate, b: ICandidate): number => a.fit.cost - b.fit.cost);
  if (close.length === 0) {
    const best: ICandidate = found.reduce((a: ICandidate, b: ICandidate): ICandidate => (b.fit.cost < a.fit.cost ? b : a));
    const worst: number = best.fit.errorsPx.indexOf(Math.max(...best.fit.errorsPx));
    return refuse(
      `$input.anchors[${worst}]`,
      `The camera misses this anchor by ${best.fit.errorsPx[worst]!.toPrecision(3)} px, beyond the pixel tolerance.`,
    );
  }
  const confirmed: ICandidate[] = close.filter(({ checksPx }: ICandidate): boolean =>
    checksPx.every((error: number): boolean => error <= tolerancePx));
  if (confirmed.length === 0) {
    const worst: number = close[0]!.checksPx.indexOf(Math.max(...close[0]!.checksPx));
    return refuse(`$input.validation[${worst}]`, "The orientation and translation miss the independent site.");
  }
  const poses: IAutoMovieRecoveryMapPose[] = confirmed.map(({ fit }: ICandidate): IAutoMovieRecoveryMapPose => {
    const turned: AutoMovieVector3Tuple = AutoMovieGeometryMatrix3.apply(fit.pose.rotation, centre);
    return {
      rotation: fit.pose.rotation,
      translation: fit.pose.translation.map((value: number, k: number): number => value * unit - turned[k]!) as AutoMovieVector3Tuple,
    };
  });
  // Detects overflow of this code's own arithmetic.
  if (poses.some(({ translation }: IAutoMovieRecoveryMapPose): boolean =>
    translation.some((value: number): boolean => Math.abs(value) === Infinity)))
    return refuse("$input.anchors", "Unrepresentable camera translation.");
  const [best] = confirmed as [ICandidate, ...ICandidate[]];
  const [pose, ...others] = poses as [IAutoMovieRecoveryMapPose, ...IAutoMovieRecoveryMapPose[]];
  return {
    success: true,
    value: {
      pose,
      alternatives: others,
      rotationSource: rotation === null ? "estimated" : looseness === null ? "supplied" : "adjusted",
      scale: scale.value,
      sensorUncertaintyPx: view.camera.uncertaintyPx,
      covariance:
        variance === null
          ? null
          : moveCovariance(best.fit.inverse, variance, AutoMovieGeometryMatrix3.apply(pose.rotation, centre), unit),
      designRatio: best.designRatio,
      maximumErrorPx: Math.max(...best.fit.errorsPx),
      anchors: best.fit.errorsPx.map((errorPx: number, i: number): Calibration.ISeed["anchors"][number] => ({
        errorPx,
        heldOutErrorPx: best.fit.heldOutErrorsPx[i]!,
      })),
      validationErrorPx: best.checksPx.length === 0 ? null : Math.max(...best.checksPx),
    },
  };
}

/** Two searches that end at one pose differ by less than the square root of their last step. */
const SAME_POSE: number = 1e-4;

/**
 * Singular ratio of the directions from the first site to the one farthest from
 * it and to the one farthest off that line. Zero for sites on one line.
 */
function measureSpread(sites: readonly Readonly<AutoMovieVector3Tuple>[]): number {
  const [first, ...rest] = sites as [AutoMovieVector3Tuple, ...AutoMovieVector3Tuple[]];
  const offsets: number[][] = rest
    .map((site: AutoMovieVector3Tuple): number[] => site.map((value: number, k: number): number => value - first[k]!))
    .filter((offset: number[]): boolean => Math.hypot(...offset) > 0);
  const axis: number[] = direct(
    offsets.reduce((a: number[], b: number[]): number[] => (Math.hypot(...b) > Math.hypot(...a) ? b : a)),
  );
  return Math.max(
    ...offsets.map((offset: number[]): number => {
      const [a, b, c] = axis as [number, number, number];
      const [d, e, f] = direct(offset) as [number, number, number];
      // The Gram matrix of two unit columns has the eigenvalues 1 ± |cos|.
      return Math.hypot(b * f - c * e, c * d - a * f, a * e - b * d) / (1 + Math.abs(a * d + b * e + c * f));
    }),
  );
}

function direct(vector: readonly number[]): number[] {
  const length: number = Math.hypot(...vector);
  return vector.map((value: number): number => value / length);
}

/**
 * Covariance of the pose in site units about the world origin.
 *
 * The fitted shift is `(t + R c) / u`, so a turn `w` of the camera also moves
 * `t` by `(R c) x w`.
 */
function moveCovariance(
  inverse: readonly (readonly number[])[],
  variance: number,
  turned: Readonly<AutoMovieVector3Tuple>,
  unit: number,
): number[][] {
  const skew: readonly number[] = AutoMovieGeometryMatrix3.skew(turned);
  const chain: number[][] = [0, 1, 2, 3, 4, 5].map((row: number): number[] =>
    [0, 1, 2, 3, 4, 5].map((column: number): number =>
      row < 3
        ? row === column ? 1 : 0
        : column < 3 ? skew[3 * (row - 3) + column]! : row === column ? unit : 0));
  function multiply(a: readonly (readonly number[])[], b: readonly (readonly number[])[]): number[][] {
    return a.map((row: readonly number[]): number[] =>
      b[0]!.map((_: number, column: number): number =>
        row.reduce((sum: number, value: number, k: number): number => sum + value * b[k]![column]!, 0)));
  }
  const transposed: number[][] = chain.map((_: number[], column: number): number[] =>
    chain.map((row: number[]): number => row[column]!));
  return multiply(multiply(chain, inverse), transposed).map((row: number[]): number[] =>
    row.map((value: number): number => value * variance));
}

interface ICandidate {
  readonly fit: IRecoveryPhotoPoseFit;
  readonly designRatio: number;
  readonly checksPx: readonly number[];
}

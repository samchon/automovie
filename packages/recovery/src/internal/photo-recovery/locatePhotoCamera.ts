import {
  AutoMovieGeometryMath,
  AutoMovieGeometryMatrix3,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryCameraChartCreation,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryMapPose,
  IAutoMovieRecoveryResectionDesign,
} from "../contracts";

import type { AutoMovieRecoveryPhotoCalibration } from "../../photo/AutoMovieRecoveryPhotoCalibration";
import { transformRecoveryMapPoint } from "../camera-calibration/transformRecoveryMapPoint";
import { createRecoveryPixelRay } from "../camera-pose-estimation/createRecoveryPixelRay";
import { solveRecoveryPointPose } from "../camera-pose-estimation/solveRecoveryPointPose";
import type { RecoverySolverRefusal } from "../operation-results/RecoverySolverRefusal";
import { readRecoverySolverRefusal } from "../operation-results/readRecoverySolverRefusal";
import { recoveryFinding } from "../operation-results/recoveryFinding";
import { undecidedRecoveryFinding } from "../operation-results/undecidedRecoveryFinding";
import { settleRecoverySettings } from "../operation-settings/settleRecoverySettings";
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
 * remain, the closest first. Where none meets it, the closest one comes back
 * with the point that it misses most.
 *
 * The fit runs in units of the spread of the sites about their middle, so sites
 * in any unit and at any distance from the origin are placed alike.
 *
 * A setting without a meaning is assumed and named. A tolerance of zero has one:
 * no camera meets it, so the closest comes back.
 */
export function locatePhotoCamera(
  input: AutoMovieRecoveryPhotoCalibration.ILocation,
): IAutoMovieResult<AutoMovieRecoveryPhotoCalibration.ISeed, IAutoMovieRecoveryError, AutoMovieRecoveryPhotoCalibration.ISeed | null> {
  const errors: IAutoMovieRecoveryError[] = [];
  const { view, anchors, minimumRatio, tolerancePx } = settleRecoverySettings(
    input,
    "$input",
    ["minimumRatio", "tolerancePx"],
    errors,
    { tolerancePx: { least: 0, assumed: 1 } },
  );
  const budget: AutoMovieRecoveryPhotoCalibration.ILocation["budget"] = settleRecoverySettings(
    input.budget,
    "$input.budget",
    ["maxSingularSweeps", "maxRefinementIterations"],
    errors,
  );
  let rotation: readonly number[] | null = input.rotation ?? null;
  let looseness: number | null = input.rotationUncertaintyRadians ?? null;
  const validation: readonly AutoMovieRecoveryPhotoCalibration.IAnchor[] = input.validation ?? [];
  const maxIterations: number = budget.maxRefinementIterations ?? Infinity;
  function tell(path: string, reason: string): void {
    errors.push(recoveryFinding(path, "refused", reason));
  }
  function refuse(
    path: string,
    reason: string,
  ): IAutoMovieResult.IFailure<null, IAutoMovieRecoveryError> {
    tell(path, reason);
    return { success: false, value: null, errors };
  }
  const prepared: ReturnType<typeof preparePhotoChart> = preparePhotoChart(
    view,
  );
  if (!prepared.success) errors.push(...prepared.errors);
  const chart: IAutoMovieRecoveryCameraChartCreation.IResult | null = prepared.value;
  if (chart === null) return { success: false, value: null, errors };
  function representable(value: number): boolean {
    return value - value === 0;
  }
  function reciprocalRepresentable(value: number): boolean {
    const reciprocal: number = 1 / value;
    return reciprocal > 0 && reciprocal < Infinity;
  }
  const validLooseness: boolean = looseness === null ||
    (looseness > 0 && looseness < Infinity && reciprocalRepresentable(looseness));
  if (looseness !== null && (rotation === null || !validLooseness)) {
    tell(
      "$input.rotationUncertaintyRadians",
      "Give a positive uncertainty together with an orientation, or omit it.",
    );
    looseness = null;
  }
  const wrong: string | null = rotation === null
    ? null
    : checkPhotoRotation(rotation);
  if (wrong !== null) {
    // The anchors can still give the orientation.
    tell("$input.rotation", wrong);
    rotation = null;
    looseness = null;
  }
  const least: number = rotation === null ? 3 : 2;
  if (anchors.length < least)
    return refuse("$input.anchors", `Give at least ${least} anchors ${rotation === null ? "where the orientation is unknown" : "for a known orientation"}.`);
  for (
    const [name, list] of
    [["anchors", anchors], ["validation", validation]] as const
  )
    for (const [i, { site, pixel: [x, y], uncertaintyPx }] of list.entries()) {
      // The projection does not end at the edge of the picture.
      const inside: boolean = x >= -0.5 &&
        x < view.width - 0.5 &&
        y >= -0.5 &&
        y < view.height - 0.5;
      if (!inside)
        tell(`$input.${name}[${i}].pixel`, "Use a pixel inside this corrected view.");
      if (name === "validation" && !site.every(representable))
        tell(`$input.${name}[${i}].site`, "Use a representable site.");
      const positiveUncertainty: boolean = uncertaintyPx === undefined ||
        (uncertaintyPx > 0 && uncertaintyPx < Infinity && reciprocalRepresentable(uncertaintyPx));
      if (!positiveUncertainty)
        tell(`$input.${name}[${i}].uncertaintyPx`, "Use a positive standard deviation or omit it.");
    }

  // Residuals carry their own uncertainty once any of them has to be weighed against another.
  const admittedUncertainty: boolean = view.camera.uncertaintyPx === null ||
    (view.camera.uncertaintyPx >= 0 && view.camera.uncertaintyPx < Infinity);
  let common: number | null = admittedUncertainty ? view.camera.uncertaintyPx : null;
  if (common !== null && common > 0 && !reciprocalRepresentable(common)) {
    tell("$input.view.camera.uncertaintyPx", "Use a standard deviation with a representable reciprocal or null.");
    common = null;
  }
  const stated: number[] = anchors.flatMap(
    ({ uncertaintyPx }: AutoMovieRecoveryPhotoCalibration.IAnchor): number[] =>
      uncertaintyPx !== undefined && uncertaintyPx > 0 && uncertaintyPx < Infinity && reciprocalRepresentable(uncertaintyPx)
        ? [uncertaintyPx]
        : [],
  );
  // An anchor of unknown uncertainty counts no more than the least certain one.
  const usual: number = common !== null && common > 0
    ? common
    : Math.max(0, ...stated);
  if (looseness !== null && usual === 0) {
    tell(
      "$input.rotationUncertaintyRadians",
      "State the pixel uncertainty of the anchors or of the view, so that the orientation can be weighed against them.",
    );
    looseness = null;
  }
  const weighed: boolean = looseness !== null || stated.length > 0;
  if (weighed && (common === null || common === 0))
    for (const [i, { uncertaintyPx }] of anchors.entries())
      if (uncertaintyPx === undefined)
        tell(`$input.anchors[${i}].uncertaintyPx`,
          "State the pixel uncertainty of every anchor or of the view, so that the evidence can be weighed.");
  const weights: number[] = anchors.map(
    ({ uncertaintyPx }: AutoMovieRecoveryPhotoCalibration.IAnchor): number => {
      if (!weighed) return 1;
      const denominator: number = uncertaintyPx !== undefined &&
        uncertaintyPx > 0 && uncertaintyPx < Infinity && reciprocalRepresentable(uncertaintyPx)
        ? uncertaintyPx
        : usual;
      const reciprocal: number = 1 / denominator;
      return reciprocal > 0 && reciprocal < Infinity ? reciprocal : 1;
    },
  );
  let variance: number | null = weighed ? 1 : common === null ? null : common === 0 ? 0 : null;
  if (!weighed && common !== null && common > 0) {
    const squared: number = common * common;
    if (squared > 0 && squared < Infinity) variance = squared;
    else tell("$input.view.camera.uncertaintyPx", "The stated uncertainty is outside the representable covariance range.");
  }

  const count: number = anchors.length;
  const centre: AutoMovieVector3Tuple = [0, 1, 2].map((k: number): number =>
    anchors.reduce(
      (sum: number, { site }: AutoMovieRecoveryPhotoCalibration.IAnchor): number => sum + site[k]! / count,
      0,
    ),
  ) as AutoMovieVector3Tuple;
  const unit: number = Math.max(
    ...anchors.map(({ site }: AutoMovieRecoveryPhotoCalibration.IAnchor): number =>
      Math.max(...site.map((value: number, k: number): number => Math.abs(value - centre[k]!)))),
  );
  // Detects overflow of this code's own arithmetic.
  const representableSpan: boolean = unit > 0 && unit < Infinity;
  if (!representableSpan) {
    if (unit === 0) return refuse("$input.anchors", "The anchor sites coincide.");
    return refuse("$input.anchors", "Unrepresentable distance between the anchor sites.");
  }
  function normalize({ site }: AutoMovieRecoveryPhotoCalibration.IAnchor): AutoMovieVector3Tuple {
    return site.map(
      (value: number, k: number): number => (value - centre[k]!) / unit,
    ) as AutoMovieVector3Tuple;
  }
  const points: AutoMovieVector3Tuple[] = anchors.map(normalize);
  const checks: { readonly index: number; readonly point: AutoMovieVector3Tuple; readonly anchor: AutoMovieRecoveryPhotoCalibration.IAnchor }[] =
    validation.flatMap((anchor, index) => {
      const [x, y] = anchor.pixel;
      const measurable: boolean = representable(x) && representable(y) && anchor.site.every(representable);
      return measurable ? [{ index, point: normalize(anchor), anchor }] : [];
    });
  if (checks.length > 0 && measureSpread([...points, ...checks.map(({ point }) => point)]) < minimumRatio)
    tell("$input.validation", "Use an independent site away from the anchor line.");

  const scale: ReturnType<typeof measureRecoveryPhotoScale> =
    measureRecoveryPhotoScale(input.distances ?? [], input.siteUnitM ?? null);
  if (!scale.success) errors.push(...scale.errors);

  const problem: IRecoveryPhotoPoseProblem = {
    points,
    pixels: anchors.map(
      ({ pixel }: AutoMovieRecoveryPhotoCalibration.IAnchor): AutoMovieRecoveryPhotoCalibration.IAnchor["pixel"] => pixel,
    ),
    weights,
    intrinsic: chart.matrix,
    orientation: rotation === null
      ? null
      : { rotation, weight: looseness === null ? null : 1 / looseness },
    minimumRatio,
    maxSingularSweeps: budget.maxSingularSweeps,
    maxIterations,
  };
  const found: ICandidate[] = [];
  try {
    const rays: AutoMovieVector3Tuple[] = anchors.map(
      ({ pixel }: AutoMovieRecoveryPhotoCalibration.IAnchor): AutoMovieVector3Tuple =>
        createRecoveryPixelRay(chart.inverse, [pixel[0], pixel[1]]),
    );
    // The kernel treats directions at eight roundings of its size as null.
    const floor: number = Math.max(
      minimumRatio,
      8 * Number.EPSILON * 3 * count,
    );
    const starts: { pose: IAutoMovieRecoveryMapPose; designRatio: number }[] = [];
    if (rotation === null) {
      const design: IAutoMovieRecoveryResectionDesign =
        solveRecoveryPointPose(rays, points, floor, {
          ...budget,
          maxRefinementIterations: maxIterations,
        });
      starts.push(...[design, ...design.alternatives].map(
        ({ pose, designRatio }: IAutoMovieRecoveryResectionDesign.IMinimum) => ({ pose, designRatio }),
      ));
    } else {
      const { translation, designRatio } = startRecoveryPhotoTranslation(
        rotation,
        rays,
        points,
        weights,
        floor,
        budget,
      );
      starts.push({
        pose: { rotation: [...rotation], translation },
        designRatio,
      });
    }
    for (const { pose, designRatio } of starts) {
      const fit: IRecoveryPhotoPoseFit = refineRecoveryPhotoPose(pose, problem);
      const known: boolean = found.some((other: ICandidate): boolean =>
        AutoMovieGeometryMath.norm(other.fit.pose.rotation.map((
          value: number,
          i: number,
        ): number => value - fit.pose.rotation[i]!)) <= SAME_POSE);
      if (known) continue;
      // Site units can lose a translation increment when the origin is far
      // away. Test exactly the pose that a caller will use for projection.
      let turned: AutoMovieVector3Tuple;
      try {
        turned = AutoMovieGeometryMatrix3.apply(fit.pose.rotation, centre);
      } catch (error: unknown) {
        if (readRecoverySolverRefusal(error)?.termination !== "nonfinite") throw error;
        continue;
      }
      const published: IAutoMovieRecoveryMapPose = {
        rotation: fit.pose.rotation,
        translation: fit.pose.translation.map((
          value: number,
          k: number,
        ): number => value * unit - turned[k]!) as AutoMovieVector3Tuple,
      };
      if (!published.translation.every(representable)) continue;
      const errorsPx: number[] = anchors.map((anchor): number => miss(published, anchor));
      if (!errorsPx.every(representable)) continue;
      found.push({
        fit: { ...fit, pose: published, errorsPx },
        turned,
        designRatio,
        checksPx: checks.map(({ anchor }): number => miss(published, anchor)),
      });
    }
  } catch (error: unknown) {
    const refusal: RecoverySolverRefusal | null = readRecoverySolverRefusal(
      error,
    );
    if (refusal === null) throw error;
    errors.push(...undecidedRecoveryFinding(
      "$input.anchors",
      { termination: refusal.termination },
      "The rays of the anchors determine the camera.",
      refusal.message,
      "Use anchors that are farther apart in the photo and not on one line, or raise the iteration limits.",
    ).errors);
    return { success: false, value: null, errors };
  }
  function miss(
    pose: IAutoMovieRecoveryMapPose,
    { pixel, site }: AutoMovieRecoveryPhotoCalibration.IAnchor,
  ): number {
    const point: AutoMovieVector3Tuple = [...site];
    let at: AutoMovieVector3Tuple;
    try {
      at = transformRecoveryMapPoint(pose, point).camera;
    } catch (error: unknown) {
      // An extreme validation site can overflow an otherwise usable pose.
      if (readRecoverySolverRefusal(error)?.termination !== "nonfinite") throw error;
      return Infinity;
    }
    if (at[2] <= 0 || at[2] === Infinity) return Infinity;
    const [x, y] = sampleRecoveryPhotoLens(at[0] / at[2], at[1] / at[2], {
      matrix: chart!.matrix,
      distortion: null,
    }).pixel;
    const error: number = AutoMovieGeometryMath.hypot(x - pixel[0], y - pixel[1]);
    // Detects overflow or invalid arithmetic in validation reprojection.
    return error >= 0 && error < Infinity ? error : Infinity;
  }

  if (found.length === 0)
    return refuse("$input.anchors", "Unrepresentable camera translation or projection.");
  const ranked: ICandidate[] = found.sort(
    (a: ICandidate, b: ICandidate): number => a.fit.cost - b.fit.cost,
  );
  const close: ICandidate[] = ranked.filter(
    ({ fit }: ICandidate): boolean => Math.max(...fit.errorsPx) <= tolerancePx,
  );
  const confirmed: ICandidate[] = close.filter(
    ({ checksPx }: ICandidate): boolean =>
      checksPx.every((error: number): boolean => error < Infinity && error <= tolerancePx),
  );
  const chosen: ICandidate[] = confirmed.length > 0
    ? confirmed
    : [(close.length > 0 ? close : ranked)[0]!];
  const [best] = chosen as [ICandidate, ...ICandidate[]];
  if (close.length === 0) {
    const worst: number = best.fit.errorsPx.indexOf(
      Math.max(...best.fit.errorsPx),
    );
    tell(
      `$input.anchors[${worst}]`,
      `The camera misses this anchor by ${best.fit.errorsPx[worst]!.toPrecision(3)} px, beyond the pixel tolerance.`,
    );
  }
  if (best.checksPx.some((error: number): boolean => error === Infinity || error > tolerancePx))
    tell(`$input.validation[${checks[best.checksPx.indexOf(Math.max(...best.checksPx))]!.index}]`,
      "The orientation and translation miss the independent site.");
  const poses: IAutoMovieRecoveryMapPose[] = chosen.map(({ fit }): IAutoMovieRecoveryMapPose => fit.pose);
  const [pose, ...others] = poses as [IAutoMovieRecoveryMapPose, ...IAutoMovieRecoveryMapPose[]];
  const missed: number | null = best.checksPx.length === 0
    ? null
    : Math.max(...best.checksPx);
  const representableMiss: boolean = missed !== null && missed >= 0 && missed < Infinity;
  let covariance: number[][] | null = null;
  if (variance !== null) {
    const raw: number[][] = moveCovariance(
      best.fit.inverse,
      variance,
      best.turned,
      unit,
    );
    if (raw.every((row: number[]): boolean => row.every(representable))) covariance = raw;
    else tell("$input.view.camera.uncertaintyPx", "The covariance is outside the representable range.");
  }
  const value: AutoMovieRecoveryPhotoCalibration.ISeed = {
    pose,
    alternatives: others,
    rotationSource: rotation === null ? "estimated" : looseness === null ? "supplied" : "adjusted",
    scale: scale.value,
    sensorUncertaintyPx: common,
    covariance,
    designRatio: best.designRatio,
    maximumErrorPx: Math.max(...best.fit.errorsPx),
    anchors: best.fit.errorsPx.map((
      errorPx: number,
      i: number,
    ): AutoMovieRecoveryPhotoCalibration.ISeed["anchors"][number] => {
      const heldOut: number | null = best.fit.heldOutErrorsPx[i]!;
      return {
        errorPx,
        heldOutErrorPx: heldOut !== null && representable(heldOut) ? heldOut : null,
      };
    }),
    // A site behind the camera has no pixel to miss.
    validationErrorPx: representableMiss ? missed : null,
  };
  return errors.length === 0
    ? { success: true, value }
    : { success: false, value, errors };
}

/** Two searches that end at one pose differ by less than the square root of their last step. */
const SAME_POSE: number = 1e-4;

/**
 * Singular ratio of the directions from the first site to the one farthest from
 * it and to the one farthest off that line. Zero for sites on one line.
 */
function measureSpread(
  sites: readonly Readonly<AutoMovieVector3Tuple>[],
): number {
  const [first, ...rest] = sites as [AutoMovieVector3Tuple, ...AutoMovieVector3Tuple[]];
  const offsets: number[][] = rest
    .map((site: AutoMovieVector3Tuple): number[] => site.map((
      value: number,
      k: number,
    ): number => value - first[k]!))
    .filter((offset: number[]): boolean => AutoMovieGeometryMath.norm(offset) > 0);
  const axis: number[] = direct(
    offsets.reduce(
      (a: number[], b: number[]): number[] => (AutoMovieGeometryMath.norm(b) > AutoMovieGeometryMath.norm(a)
        ? b
        : a),
    ),
  );
  return Math.max(
    ...offsets.map((offset: number[]): number => {
      const [a, b, c] = axis as [number, number, number];
      const [d, e, f] = direct(offset) as [number, number, number];
      // The Gram matrix of two unit columns has the eigenvalues 1 ± |cos|.
      return AutoMovieGeometryMath.hypot(b * f - c * e, c * d - a * f, a * e - b * d) / (1 + Math.abs(a * d + b * e + c * f));
    }),
  );
}

function direct(vector: readonly number[]): number[] {
  const length: number = AutoMovieGeometryMath.norm(vector);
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
        ? row === column
          ? 1
          : 0
        : column < 3
          ? skew[3 * (row - 3) + column]!
          : row === column
            ? unit
            : 0,
    ),
  );
  function multiply(
    a: readonly (readonly number[])[],
    b: readonly (readonly number[])[],
  ): number[][] {
    return a.map((row: readonly number[]): number[] =>
      b[0]!.map((_: number, column: number): number =>
        row.reduce(
          (sum: number, value: number, k: number): number => sum + value * b[k]![column]!,
          0,
        ),
      ),
    );
  }
  const transposed: number[][] = chain.map(
    (_: number[], column: number): number[] =>
      chain.map((row: number[]): number => row[column]!),
  );
  return multiply(multiply(chain, inverse), transposed).map(
    (row: number[]): number[] =>
      row.map((value: number): number => value * variance),
  );
}

interface ICandidate {
  readonly turned: AutoMovieVector3Tuple;
  readonly fit: IRecoveryPhotoPoseFit;
  readonly designRatio: number;
  readonly checksPx: readonly number[];
}

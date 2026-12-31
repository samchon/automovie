import {
  AutoMovieGeometryBernsteinAlgebra64,
  AutoMovieGeometryExactPolynomialsOperations,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import type {
  AutoMovieCubicBezierControls3,
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieCubicCriticalParameters,
  IAutoMoviePiecewisePlanarCurveSource,
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryCurveBundle,
  IAutoMovieRecoveryError,
  IAutoMovieRecoverySections,
} from "../contracts";

import { readRecoveryBezierSpan } from "../curve-conversion/readRecoveryBezierSpan";
import { measureRecoveryTurnDegrees } from "../mesh-measurement/measureRecoveryTurnDegrees";
import { refuseRecoveryAdmission } from "../operation-results/refuseRecoveryAdmission";
import type { IRecoveryPlanarSpan } from "./IRecoveryPlanarSpan";
import { findRecoveryCubicCriticalParameters } from "./findRecoveryCubicCriticalParameters";
import { prepareRecoveryPlanarSource } from "./prepareRecoveryPlanarSource";

/**
 * Orthogonal projection commutes with Bernstein evaluation. Since the
 * basis is nonnegative and sums to one, each control's normal distance
 * bounds its contribution to the whole curve's maximum departure from
 * the plane. This test conservatively rejects escaping handles.
 *
 * The frame's directions are read and not their lengths: `n` gives the plane,
 * `u` the first axis inside it and `v` the side of the second. A frame saved
 * with few digits is thereby made exact and not refused.
 */
export function prepareRecoveryPlanarSection(
  curve: IAutoMovieRecoveryCurveBundle.ICurve,
  frame: IAutoMovieRecoverySections.IFrame,
  coordinateMm: number,
  planeToleranceMm: number,
  compact?: ISectionFeatures,
): IAutoMovieResult<IAutoMoviePiecewisePlanarCurveSource, IAutoMovieRecoveryError.IAdmission, null> {
  const errors: IAutoMovieRecoveryError.IAdmission[] = [];
  function reject(
    path: string,
    value: unknown,
    expected: string,
    reason: string,
  ): void {
    errors.push(...refuseRecoveryAdmission(
      path, value, expected, reason, "Check the registered cubic, frame and plane in millimetres.",
    ).errors);
  }
  if (planeToleranceMm < 0)
    reject("$input.planeToleranceMm", planeToleranceMm, "A finite nonnegative length.", "Invalid plane tolerance.");
  const { originMm } = frame;
  const n: AutoMovieVector3Tuple | null = AutoMovieGeometrySolidVector.unit(
    frame.n,
  );
  const u: AutoMovieVector3Tuple | null = n === null
    ? null
    : AutoMovieGeometrySolidVector.unit(
        AutoMovieGeometrySolidVector.sub(
          frame.u,
          AutoMovieGeometrySolidVector.scale(
            n,
            AutoMovieGeometrySolidVector.dot(frame.u, n),
          ),
        ),
      );
  const v: AutoMovieVector3Tuple | null = n === null || u === null
    ? null
    : AutoMovieGeometrySolidVector.cross(n, u);
  if (v === null || AutoMovieGeometrySolidVector.dot(v, frame.v) <= 0)
    reject("$input.frame", frame, "A right-handed frame with a normal and an axis in its plane.", "Invalid cutting frame.");
  if (!curve.name.trim())
    reject("$input.curve.name", curve.name, "A named cubic.", "Missing contour identity.");
  if (!curve.spans.length || curve.spans.length !== curve.phaseIntervals.length)
    reject("$input.curve.phaseIntervals", curve.phaseIntervals.length, "One width per span.", "Incomplete curve.");
  if (compact !== undefined) {
    if (compact.cornerDegrees <= 0 || compact.cornerDegrees >= 180)
      reject("$input.cornerDegrees", compact.cornerDegrees, "A turn strictly between 0 and 180 degrees.", "Invalid corner threshold.");
    for (const [i, seam] of compact.requiredSeams.entries())
      if (!Number.isInteger(seam) || seam < 1 || seam >= curve.spans.length)
        reject(`$input.requiredSeams[${i}]`, seam, "The zero-based index of a span after the first.", "Missing interior seam.");
  }
  let end: number = 0;
  const seams: number[] = [];
  for (const [i, width] of curve.phaseIntervals.entries()) {
    seams.push(end);
    const next: number = end + width;
    // Detects arithmetic overflow in phase accumulation.
    if (next > end && next !== Infinity) end = next;
    else reject(`$input.curve.phaseIntervals[${i}]`, width, "A positive width advancing the phase.", "Unresolved phase interval.");
  }
  if (errors.length || n === null || u === null || v === null)
    return { success: false, value: null, errors };
  const origin: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(
    originMm,
    AutoMovieGeometrySolidVector.scale(n, coordinateMm),
  );
  const spans: IRecoveryPlanarSpan[] = [];
  const knots: Set<number> = new Set(seams.slice(1));
  const breaks: Set<number> = compact === undefined
    ? new Set(knots)
    : new Set(compact.requiredSeams.map((i: number): number => seams[i]!));
  for (const [i, width] of curve.phaseIntervals.entries()) {
    const path: string = `$input.curve.spans[${i}]`;
    const controls: AutoMovieCubicBezierControls3 | null =
      curve.type === "cubicBezier"
        ? curve.spans[i]!
        : readRecoveryBezierSpan(curve.spans[i]!, width);
    if (controls === null) {
      reject(path, curve.spans[i], "Representable Bernstein controls.", "Unrepresentable cubic handle.");
      continue;
    }
    const previous: number = i === 0 ? curve.spans.length - 1 : i - 1;
    const last: Readonly<AutoMovieVector3Tuple> = curve.type === "cubicBezier"
      ? curve.spans[previous]![3]
      : curve.spans[previous]!.end;
    if ((i > 0 || curve.closed) &&
        controls[0].some((x: number, k: number): boolean => x !== last[k]))
      reject(path, i, "Matching incident endpoints.", "A contour seam is disconnected.");
    const points: AutoMovieVector2Tuple[] = [];
    for (const [j, control] of controls.entries()) {
      const delta: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(
        control,
        origin,
      );
      const distance: number = Math.abs(
        AutoMovieGeometrySolidVector.dot(delta, n),
      );
      const x: number = AutoMovieGeometrySolidVector.dot(delta, u);
      const y: number = AutoMovieGeometrySolidVector.dot(delta, v);
      // Detects arithmetic overflow when projecting the control point onto the plane.
      if (
        distance > planeToleranceMm ||
        Math.abs(x) === Infinity ||
        Math.abs(y) === Infinity
      )
        reject(`${path}[${j}]`, control, "A finite control inside the admitted plane band.", "Invalid section control.");
      else points.push([x, y]);
    }
    if (points.length !== 4) continue;
    const start: number = seams[i]!;
    const span: IRecoveryPlanarSpan = {
      start,
      width,
      u: [points.map((p: AutoMovieVector2Tuple): number => p[0])],
      v: [points.map((p: AutoMovieVector2Tuple): number => p[1])],
    };
    spans.push(span);
    let valid: boolean = true;
    for (const jets of [span.u, span.v]) {
      for (let order: number = 1; order <= 3; order++) {
        const net: number[] = AutoMovieGeometryBernsteinAlgebra64.dScalar(
          jets[order - 1]!,
          1 / width,
        );
        // Detects arithmetic overflow in the scaled Bernstein derivative.
        if (net.some(
          (value: number): boolean => Math.abs(value) === Infinity,
        )) {
          valid = false;
          break;
        }
        jets.push(net);
      }
    }
    if (!valid) {
      reject(
        path,
        width,
        "Finite derivatives in the saved phase.",
        "Unrepresentable cubic derivative.",
      );
      continue;
    }
    if (compact !== undefined && i > 0 && errors.length === 0) {
      const before: IRecoveryPlanarSpan = spans[i - 1]!;
      const turn: number | null = measureRecoveryTurnDegrees(
        [before.u[1]![2]!, before.v[1]![2]!, 0],
        [span.u[1]![0]!, span.v[1]![0]!, 0],
      );
      if (turn === null || turn >= compact.cornerDegrees ||
          support(before.u[1]!, span.u[1]!) || support(before.v[1]!, span.v[1]!))
        breaks.add(start);
    }
    // Preserve genuine bends. Curvature sign changes cannot be represented
    // by one regular positive-weight rational quadratic.
    const critical: IAutoMovieCubicCriticalParameters = findRecoveryCubicCriticalParameters(
      {
        start: points[0]!,
        firstControl: points[1]!,
        secondControl: points[2]!,
        end: points[3]!,
      },
    );
    const stop: number = seams[i + 1] ?? end;
    function remember(root: number, split: boolean): void {
      const phase: number = start + root * width;
      if (phase > start && phase < stop) {
        knots.add(phase);
        if (split) breaks.add(phase);
      }
    }
    // For a degree-elevated segment each velocity component has three
    // equal coefficients. Rounding the two handles can manufacture an
    // arbitrary curvature root, including one ulp from a seam. Use the
    // same relative roundoff as the Ghosh tangent test on each component.
    // The Bernstein hull then bounds every velocity by the same spread.
    // Keep those roots for observation, without forcing a zero-length
    // chord. Neither the measured controls nor the fit tolerance change.
    const affine: boolean = compact === undefined && [span.u, span.v].every((
      jets: number[][],
    ): boolean => {
      const velocity: number[] = jets[1]!;
      const low: number = Math.min(...velocity);
      const high: number = Math.max(...velocity);
      return high - low <= 128 * Number.EPSILON * Math.max(Math.abs(low), Math.abs(high));
    });
    if (compact === undefined)
      for (const root of critical.zeroCurvature) remember(root, !affine);
    for (const root of critical.stationary) remember(root, true);
    // Axis supports occur at endpoints or at zeros of the two quadratic
    // velocity components. Include both so a fitted arc retains calipers.
    for (const jets of [span.u, span.v]) {
      const velocity: number[] = jets[1]!;
      // Positive Bernstein basis functions exclude isolated interior
      // zeros when the control coefficients share a weak sign.
      if (Math.min(...velocity) >= 0 || Math.max(...velocity) <= 0) continue;
      const scale: number = Math.max(...velocity.map(Math.abs));
      const a: number = velocity[0]! / scale;
      const b: number = velocity[1]! / scale;
      const c: number = velocity[2]! / scale;
      for (
        const root of
        AutoMovieGeometryExactPolynomialsOperations.rootsViewPolynomial([a, 2 * (b - a), a - 2 * b + c])
      )
        remember(root, true);
    }
    if (compact === undefined)
      for (const root of critical.affineCritical) remember(root, false);
  }
  if (errors.length) return { success: false, value: null, errors };
  function sorted(a: number, b: number): number {
    return a - b;
  }
  return {
    success: true,
    value: prepareRecoveryPlanarSource(
      spans,
      end,
      curve.closed,
      [...breaks].sort(sorted),
      [...knots].sort(sorted),
    ),
  };
}

/**
 * The nearest nonzero velocity control on each side gives the one-sided sign.
 *
 * Keep both ends of a constant run when it touches a varying coordinate.
 */
function support(before: readonly number[], after: readonly number[]): boolean {
  const left: number = before[2] || before[1] || before[0]!;
  const right: number = after[0] || after[1] || after[2]!;
  return Math.sign(left) !== Math.sign(right);
}

interface ISectionFeatures {
  cornerDegrees: number;
  requiredSeams: readonly number[];
}

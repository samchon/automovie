import { AutoMovieGeometryCurveMath64 } from "@automovie/geometry";
import type {
  AutoMovieCubicBezierControls3,
  IAutoMovieCubicBezierCurve64,
} from "@automovie/interface";
import type {
  AutoMovieRecoveryCurveFormat,
  IAutoMovieRecoveryCurveBundle,
  IAutoMovieRecoveryHermiteCurve,
  IAutoMovieRecoveryHermiteSpan,
} from "../contracts";

import { readRecoveryBezierSpan } from "./readRecoveryBezierSpan";
import { requireRecoveryCurvePhases } from "./requireRecoveryCurvePhases";

/** Returns a fresh Bernstein cubic with the saved physical and phase units. */
export function convertRecoveryCurve(
  curve: IAutoMovieRecoveryCurveBundle.ICurve,
  format: "bezier",
): IAutoMovieCubicBezierCurve64;

/** Returns a fresh Hermite cubic with the saved physical and phase units. */
export function convertRecoveryCurve(
  curve: IAutoMovieRecoveryCurveBundle.ICurve,
  format: "hermite",
): IAutoMovieRecoveryHermiteCurve;

/** Converts one saved cubic to the requested basis. */
export function convertRecoveryCurve(
  curve: IAutoMovieRecoveryCurveBundle.ICurve,
  format: AutoMovieRecoveryCurveFormat,
): IAutoMovieRecoveryCurveBundle.ICurve;

export function convertRecoveryCurve(
  curve: IAutoMovieRecoveryCurveBundle.ICurve,
  format: AutoMovieRecoveryCurveFormat,
): IAutoMovieRecoveryCurveBundle.ICurve {
  requireRecoveryCurvePhases(curve);
  const phaseIntervals: number[] = [...curve.phaseIntervals];
  return format === "hermite"
    ? { ...curve, type: "cubicHermite", phaseIntervals, spans: hermiteSpans(curve) }
    : { ...curve, type: "cubicBezier", phaseIntervals, spans: bezierSpans(curve) };
}

/**
 * A cubic's spans as endpoint jets over each original phase width.
 */
function hermiteSpans(
  curve: IAutoMovieRecoveryCurveBundle.ICurve,
): IAutoMovieRecoveryHermiteSpan[] {
  return curve.type === "cubicHermite"
    ? curve.spans.map(
        (
          span: IAutoMovieRecoveryHermiteSpan,
        ): IAutoMovieRecoveryHermiteSpan => ({
          start: AutoMovieGeometryCurveMath64.clone(span.start),
          end: AutoMovieGeometryCurveMath64.clone(span.end),
          startDerivative: AutoMovieGeometryCurveMath64.clone(span.startDerivative),
          endDerivative: AutoMovieGeometryCurveMath64.clone(span.endDerivative),
        }),
      )
    : curve.spans.map(
        (
          span: AutoMovieCubicBezierControls3,
          index: number,
        ): IAutoMovieRecoveryHermiteSpan =>
          AutoMovieGeometryCurveMath64.toHermite(span, curve.phaseIntervals[index]!),
      );
}

/**
 * A cubic's spans as Bernstein controls over each original phase width.
 */
function bezierSpans(
  curve: IAutoMovieRecoveryCurveBundle.ICurve,
): AutoMovieCubicBezierControls3[] {
  return curve.type === "cubicBezier"
    ? curve.spans.map(
        (span: AutoMovieCubicBezierControls3): AutoMovieCubicBezierControls3 => [
          [...span[0]], [...span[1]], [...span[2]], [...span[3]],
        ],
      )
    : curve.spans.map(
        (
          span: IAutoMovieRecoveryHermiteSpan,
          index: number,
        ): AutoMovieCubicBezierControls3 => {
          const controls: AutoMovieCubicBezierControls3 | null =
            readRecoveryBezierSpan(span, curve.phaseIntervals[index]!);
          if (controls === null)
            throw new RangeError(`Unrepresentable cubic handle in span ${index}`);
          return controls;
        },
      );
}

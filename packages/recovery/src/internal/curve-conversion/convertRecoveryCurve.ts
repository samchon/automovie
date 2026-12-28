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
  if (
    curve.spans.length === 0 ||
    curve.phaseIntervals.length !== curve.spans.length ||
    !curve.phaseIntervals.every((width: number): boolean => width > 0)
  )
    throw new Error(
      "Cubic spans and their original positive phase widths are required",
    );
  return format === "hermite"
    ? { ...curve, type: "cubicHermite", spans: hermiteSpans(curve) }
    : { ...curve, type: "cubicBezier", spans: bezierSpans(curve) };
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
    ? [...curve.spans]
    : curve.spans.map(
        (
          span: IAutoMovieRecoveryHermiteSpan,
          index: number,
        ): AutoMovieCubicBezierControls3 =>
          AutoMovieGeometryCurveMath64.hermite(
            AutoMovieGeometryCurveMath64.clone(span.start),
            AutoMovieGeometryCurveMath64.clone(span.end),
            AutoMovieGeometryCurveMath64.clone(span.startDerivative),
            AutoMovieGeometryCurveMath64.clone(span.endDerivative),
            curve.phaseIntervals[index]!,
          ),
      );
}

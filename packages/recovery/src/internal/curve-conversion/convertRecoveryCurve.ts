import { AutoMovieCoreCurveMath64 } from "@automovie/core";
import type {
  AutoMovieCubicBezierControls3,
  AutoMovieRecoveryCurveFormat,
  IAutoMovieCubicBezierCurve64,
  IAutoMovieRecoveryCurveBundle,
  IAutoMovieRecoveryHermiteCurve,
  IAutoMovieRecoveryHermiteSpan,
} from "@automovie/interface";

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
          start: AutoMovieCoreCurveMath64.clone(span.start),
          end: AutoMovieCoreCurveMath64.clone(span.end),
          startDerivative: AutoMovieCoreCurveMath64.clone(span.startDerivative),
          endDerivative: AutoMovieCoreCurveMath64.clone(span.endDerivative),
        }),
      )
    : curve.spans.map(
        (
          span: AutoMovieCubicBezierControls3,
          index: number,
        ): IAutoMovieRecoveryHermiteSpan =>
          AutoMovieCoreCurveMath64.toHermite(span, curve.phaseIntervals[index]!),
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
          AutoMovieCoreCurveMath64.hermite(
            AutoMovieCoreCurveMath64.clone(span.start),
            AutoMovieCoreCurveMath64.clone(span.end),
            AutoMovieCoreCurveMath64.clone(span.startDerivative),
            AutoMovieCoreCurveMath64.clone(span.endDerivative),
            curve.phaseIntervals[index]!,
          ),
      );
}

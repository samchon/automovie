import type {
  AutoMovieCubicBezierControls3,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryEventCurveArc,
  IAutoMovieRecoveryEventCurveCoefficients,
  IAutoMovieRecoveryEventCurvePiece,
} from "../contracts";

import { RecoveryRefusal } from "../operation-results/RecoveryRefusal";
import { computeRecoveryEventCurveKnots } from "./computeRecoveryEventCurveKnots";
import { readRecoveryFullParentControls } from "./readRecoveryFullParentControls";
import { sameRecoveryCurvePoint } from "./sameRecoveryCurvePoint";

/**
 * Admit one named Bernstein path in millimetres and preserve original span
 * authorities and widths.
 */
export function createRecoveryEventCurve(
  curve: IAutoMovieRecoveryEventCurveCoefficients,
  authority: string = curve.name,
): IAutoMovieRecoveryEventCurveArc {
  if (
    curve.spans.length === 0 ||
    curve.spans.length !== curve.phaseIntervals.length
  )
    throw new RecoveryRefusal(
      "invalid-input",
      "Named cubic spans and widths must have equal positive cardinality",
    );
  const arc: IAutoMovieRecoveryEventCurveArc = {
    id: authority,
    closed: curve.closed,
    pieces: curve.spans.map(
      (
        net: AutoMovieCubicBezierControls3,
        i: number,
      ): IAutoMovieRecoveryEventCurvePiece => ({
        width: curve.phaseIntervals[i]!,
        source: {
          authority: `${authority}.span${i}`,
          curve: {
            type: "cubicBezier",
            name: `${authority}.span${i}`,
            closed: false,
            unit: "mm",
            phaseUnit: curve.phaseUnit,
            phaseIntervals: [curve.phaseIntervals[i]!],
            spans: [net],
          },
          endpointAuthorities: [
            `${authority}.knot${i}`,
            `${authority}.knot${(i + 1) % (curve.closed ? curve.spans.length : curve.spans.length + 1)}`,
          ],
          start: 0,
          end: 1,
        },
      }),
    ),
    ...(curve.canonicalKnots
      ? { canonicalKnots: [...curve.canonicalKnots] }
      : {}),
  };
  for (const piece of arc.pieces) {
    if (!piece)
      throw new RecoveryRefusal(
        "invalid-input",
        "Every native curve span must be present",
      );
    readRecoveryFullParentControls(piece.source);
  }
  for (let i: number = 1; i < curve.spans.length; i++)
    if (!sameRecoveryCurvePoint(curve.spans[i - 1]![3], curve.spans[i]![0]))
      throw new RecoveryRefusal(
        "conflict",
        "Stored curve has conflicting C0 endpoint coefficients",
      );
  if (
    curve.closed &&
    !sameRecoveryCurvePoint(curve.spans[0]![0], curve.spans.at(-1)![3])
  )
    throw new RecoveryRefusal(
      "conflict",
      "Stored periodic curve has conflicting seam endpoints",
    );
  computeRecoveryEventCurveKnots(arc);
  return arc;
}

import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieVector2Tuple,
  IAutoMovieCompactCurveApproximation,
  IAutoMoviePiecewisePlanarCurveSource,
  IAutoMovieRegisteredPlanarCurvePiece,
  IAutoMovieRegisteredPlanarCurvePieceConic,
  IAutoMovieRegisteredPlanarCurvePiecePolynomial,
} from "@automovie/interface";
import type {
  IAutoMovieConicApproximation,
  IAutoMovieRecoveryError,
} from "../contracts";

import {
  approximateRecoveryConicsAhn,
} from "../conic-approximation/approximateRecoveryConicsAhn";
import { snapshotRecoveryPlanarPoint } from "../conic-approximation/snapshotRecoveryPlanarPoint";
import {
  validateRecoveryConicApproximation,
} from "../conic-approximation/validateRecoveryConicApproximation";
import { describeRecoverySettings } from "../operation-settings/describeRecoverySettings";
import { settleRecoverySettings } from "../operation-settings/settleRecoverySettings";
import type { IRecoveryCurveSpan } from "./IRecoveryCurveSpan";
import type { IRecoveryCurveSpans } from "./IRecoveryCurveSpans";
import type { IRecoveryErrorVerdict } from "./IRecoveryErrorVerdict";
import { countRecoveryCompactScalars } from "./countRecoveryCompactScalars";
import { createRecoveryCurveSpans } from "./createRecoveryCurveSpans";
import { decideRecoveryConicError } from "./decideRecoveryConicError";
import { decideRecoveryPolynomialError } from "./decideRecoveryPolynomialError";
import { fitRecoveryTangentPiece } from "./fitRecoveryTangentPiece";

/**
 * Fits a chart with tangent-constrained Bernstein pieces.
 *
 * Whole smooth charts are refitted with pieces of the lowest admitted degree
 * that meets the tolerance, and with optional positive bitangent conics. Source
 * knots end the source's polynomials but do not force output pieces. Every
 * polynomial fixes its endpoint positions and forward tangent directions. The
 * fit adapts Schneider's endpoint-tangent fitting and adaptive subdivision
 * (Graphics Gems, 1990); it reproduces no global minimum-control theorem.
 *
 * A piece is accepted by a bound of its error over the whole interval, never by
 * a number of samples, so a feature between two samples cannot get lost. The
 * bound needs the source as a polynomial between its knots. A source that
 * declares no degree is interpolated, and the measured distance of the
 * interpolant is added to the bound; the result then states no proven bound.
 * Topology and likeness are not judged.
 *
 * @reference [Graphics Gems](https://github.com/erich666/GraphicsGems): the fit of
 * tangents and its subdivision
 * @param curve The piecewise planar source.
 * @param given The tolerance in millimetres and the piece, depth and query
 *   budgets. One without a meaning is assumed and named in the diagnostics.
 * @returns The fitted pieces with their witnesses and diagnostics; no source
 *   observation is kept.
 */
export function approximateRecoveryCompactCurve(
  curve: IAutoMoviePiecewisePlanarCurveSource,
  given: IAutoMovieCompactCurveApproximation.IOptions,
): IAutoMovieCompactCurveApproximation.IResult {
  const found: IAutoMovieRecoveryError.IAdmission[] = [];
  const options: IAutoMovieCompactCurveApproximation.IOptions = settleRecoverySettings(
    given,
    "$options",
    ["toleranceMm", "maximumPieces", "maximumDepth", "maximumQueries"],
    found,
  );
  const diagnostics: string[] = validateRecoveryConicApproximation(curve, {
    toleranceMm: options.toleranceMm,
    maximumArcs: options.maximumPieces,
    maximumDepth: options.maximumDepth,
  });
  if (
    curve.knots.some(
      (t: number): boolean =>
        t <= curve.domain.start || t >= curve.domain.end,
    )
  )
    diagnostics.push(
      "Source observation knots must lie strictly inside the domain.",
    );
  const [lowest, highest]: [number, number] =
    typeof options.degree === "number"
      ? [options.degree, options.degree]
      : [options.degree.minimum, options.degree.maximum];
  if (
    !Number.isSafeInteger(lowest) ||
    !Number.isSafeInteger(highest) ||
    lowest < 3 ||
    highest < lowest
  )
    diagnostics.push(
      "Fitted degrees must be whole numbers from three upward in increasing order; two fixed tangents need at least a cubic.",
    );
  if (
    curve.degree !== undefined &&
    (!Number.isSafeInteger(curve.degree) ||
      curve.degree < 0 ||
      curve.degree > 11)
  )
    diagnostics.push(
      "A declared source degree must be a whole number through eleven, which derivatives through order five at both ends determine.",
    );
  const pieces: IAutoMovieRegisteredPlanarCurvePiece[] = [];
  let queries: number = 0;
  let omitted: number = 0;
  let errorBound: number = 0;

  /**
   * Report sampled coverage; source failure can explicitly clear prior pieces.
   */
  function result(
    refused: boolean = false,
  ): IAutoMovieCompactCurveApproximation.IResult {
    const retained: readonly IAutoMovieRegisteredPlanarCurvePiece[] = refused
      ? []
      : pieces;
    return {
      status:
        refused || retained.length === 0
          ? "refused"
          : omitted === 0
            ? "complete"
            : "partial",
      pieces: retained,
      maximumSampleErrorMm: retained.reduce(
        (n: number, p: IAutoMovieRegisteredPlanarCurvePiece): number =>
          Math.max(n, p.maximumSampleErrorMm),
        0,
      ),
      storedScalars: countRecoveryCompactScalars(retained),
      queries,
      diagnostics,
      errorBoundMm: refused || curve.degree === undefined ? null : errorBound,
    };
  }
  if (diagnostics.length !== 0) return result(true);
  diagnostics.push(
    ...describeRecoverySettings(found),
    curve.degree === undefined
      ? "The source declares no polynomial degree: its interpolation error is measured, not bounded."
      : "The error is bounded on every retained interval; topology and least storage are not certified.",
  );
  const observations: Map<number, Readonly<AutoMovieVector2Tuple>> = new Map();
  const queryLimit: Error = new Error(
    "Source query budget exhausted; unprocessed domains remain omitted.",
  );

  /**
   * Snapshot borrowed coordinates and bound all source callback work.
   */
  function observe(
    t: number,
    order?: 1 | 2 | 3 | 4 | 5,
    side?: "left" | "right",
  ): Readonly<AutoMovieVector2Tuple> {
    const cached: Readonly<AutoMovieVector2Tuple> | undefined =
      order === undefined ? observations.get(t) : undefined;
    if (cached !== undefined) return cached;
    if (queries >= options.maximumQueries) throw queryLimit;
    ++queries;
    const borrowed: Readonly<AutoMovieVector2Tuple> =
      order === undefined
        ? curve.evaluate(t)
        : curve.derivative(t, order, side);
    const p: Readonly<AutoMovieVector2Tuple> = snapshotRecoveryPlanarPoint(
      borrowed,
    );
    if (order === undefined) observations.set(t, p);
    return p;
  }
  const support: number[] = [
    ...new Set([
      curve.domain.start,
      ...curve.knots,
      ...curve.breaks,
      curve.domain.end,
    ]),
  ].sort((a: number, b: number): number => a - b);
  const source: IRecoveryCurveSpans = createRecoveryCurveSpans(observe, support, curve.degree);

  /**
   * Split at the source knot nearest the middle of the interval.
   *
   * Uneven observation density must not displace a central join.
   * Bisect within one polynomial or when its degree exceeds the fit budget.
   */
  function division(a: number, b: number): number {
    const middle: number = a / 2 + b / 2;
    if (curve.degree === undefined || curve.degree > highest) return middle;
    let low: number = 0, high: number = support.length - 1;
    while (high - low > 1) {
      const index: number = Math.floor((low + high) / 2);
      if (support[index]! <= middle) low = index;
      else high = index;
    }
    const left: number = support[low]!, right: number = support[high]!;
    if (left > a && (right >= b || middle - left <= right - middle)) return left;
    return right < b ? right : middle;
  }

  /** The unit direction of the source at one end, or null where it stands still. */
  function direct(
    t: number,
    side: "left" | "right",
  ): Readonly<AutoMovieVector2Tuple> | null {
    const d: Readonly<AutoMovieVector2Tuple> = observe(t, 1, side);
    const length: number = AutoMovieGeometryMath.hypot(d[0], d[1]);
    return length === 0 ? null : [d[0] / length, d[1] / length];
  }

  /** Fit and judge a piece, reading the source more finely until that decides. */
  function admit<Piece extends IAutoMovieRegisteredPlanarCurvePiece>(
    a: number,
    b: number,
    fit: (spans: readonly IRecoveryCurveSpan[]) => Piece | null,
    decide: (
      piece: Piece,
      spans: readonly IRecoveryCurveSpan[],
    ) => IRecoveryErrorVerdict,
  ): Piece | null {
    for (;;) {
      const spans: IRecoveryCurveSpan[] = source.between(a, b);
      const piece: Piece | null = fit(spans);
      if (piece === null) return null;
      const verdict: IRecoveryErrorVerdict = decide(piece, spans);
      if (verdict.accepted) {
        piece.maximumSampleErrorMm =
          Math.max(piece.maximumSampleErrorMm, verdict.sample);
        errorBound = Math.max(errorBound, verdict.bound);
        return piece;
      }
      if (verdict.coarse.length === 0) return null;
      // Bisect the source where its polynomial is too far away to decide.
      if (!verdict.coarse.map(source.refine).every(Boolean)) return null;
    }
  }

  /**
   * A leaf carries no old source span ownership.
   */
  interface Interval {
    a: number;
    b: number;
    depth: number;
  }
  const boundaries: Set<number> = new Set([
    curve.domain.start,
    ...curve.breaks,
    curve.domain.end,
  ]);
  const ordered: number[] = [...boundaries].sort(
    (a: number, b: number): number => a - b,
  );
  if (ordered.length - 1 > options.maximumPieces) {
    diagnostics.push("Initial feature charts exceed the piece budget.");
    return result(true);
  }
  const pending: Interval[] = [];
  for (let i: number = ordered.length - 2; i >= 0; --i)
    pending.push({ a: ordered[i]!, b: ordered[i + 1]!, depth: 0 });
  let leaves: number = pending.length;
  try {
    while (pending.length !== 0) {
      const interval: Interval = pending.pop()!;
      const { a, b, depth } = interval;

      let accepted: IAutoMovieRegisteredPlanarCurvePiece | null = null;
      if (options.conics === true) {
        const conic: IAutoMovieConicApproximation.IResult =
          approximateRecoveryConicsAhn(
            {
              domain: { start: a, end: b },
              breaks: [],
              closed: false,
              evaluate: (t: number): Readonly<AutoMovieVector2Tuple> =>
                observe(t),
              derivative: (
                t: number,
                order: 1 | 2 | 3 | 4 | 5,
                side?: "left" | "right",
              ): Readonly<AutoMovieVector2Tuple> => observe(t, order, side),
            },
            {
              toleranceMm: options.toleranceMm,
              maximumArcs: 1,
              maximumDepth: 1,
            },
          );
        if (
          conic.success &&
          conic.value.coverage === "complete" &&
          conic.value.arcs.length === 1
        ) {
          const candidate: IAutoMovieRegisteredPlanarCurvePieceConic = {
            ...conic.value.arcs[0]!,
            kind: "conic",
          };
          accepted = admit(a, b, (): typeof candidate => candidate, (
            piece: IAutoMovieRegisteredPlanarCurvePieceConic,
            spans: readonly IRecoveryCurveSpan[],
          ): IRecoveryErrorVerdict =>
            decideRecoveryConicError(piece, spans, options.toleranceMm),
          );
        }
      }
      const forward: Readonly<AutoMovieVector2Tuple> | null = accepted === null
        ? direct(a, "right")
        : null,
        arriving: Readonly<AutoMovieVector2Tuple> | null = accepted === null
          ? direct(b, "left")
          : null;
      if (forward !== null && arriving !== null)
        for (
          let degree: number = lowest;
          accepted === null && degree <= highest;
          degree++
        )
          accepted = admit(
            a,
            b,
            (
              spans: readonly IRecoveryCurveSpan[],
            ): IAutoMovieRegisteredPlanarCurvePiecePolynomial | null =>
              fitRecoveryTangentPiece(spans, degree, [
                { point: observe(a), tangent: forward },
                { point: observe(b), tangent: arriving },
              ]),
            (
              piece: IAutoMovieRegisteredPlanarCurvePiecePolynomial,
              spans: readonly IRecoveryCurveSpan[],
            ): IRecoveryErrorVerdict =>
              decideRecoveryPolynomialError(piece, spans, options.toleranceMm),
          );
      if (accepted !== null) {
        pieces.push(accepted);
        continue;
      }
      if (depth >= options.maximumDepth || leaves >= options.maximumPieces) {
        ++omitted;
        continue;
      }
      const middle: number = division(a, b);
      if (middle <= a || middle >= b) {
        ++omitted;
        continue;
      }
      ++leaves;
      pending.push(
        { a: middle, b, depth: depth + 1 },
        { a, b: middle, depth: depth + 1 },
      );
    }
  } catch (error) {
    if (error === queryLimit) {
      omitted += pending.length + 1;
      diagnostics.push(queryLimit.message);
    } else {
      diagnostics.push(
        `Source failure: ${error instanceof Error ? error.message : String(error)}`,
      );
      return result(true);
    }
  }
  if (omitted !== 0)
    diagnostics.push(
      `${omitted} source domain(s) omitted after piece, depth, query or numerical admission limits.`,
    );
  return result();
}

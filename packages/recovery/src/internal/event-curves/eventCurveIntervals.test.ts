import type {
  IAutoMovieRecoveryEventCurveArc,
  IAutoMovieRecoveryEventCurveCoefficients,
  IAutoMovieRecoveryEventCurvePiece,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../test/src/support/unit";
import { computeRecoveryEventCurveKnots } from "./computeRecoveryEventCurveKnots";
import { createRecoveryEventCurve } from "./createRecoveryEventCurve";
import { createRecoveryEventLine } from "./createRecoveryEventLine";
import { evaluateRecoveryEventCurve } from "./evaluateRecoveryEventCurve";
import { readRecoveryEventCurveControls } from "./readRecoveryEventCurveControls";
import { readRecoveryFullParentControls } from "./readRecoveryFullParentControls";
import { restrictRecoveryEventCurve } from "./restrictRecoveryEventCurve";
import { restrictRecoveryEventCurvePiece } from "./restrictRecoveryEventCurvePiece";
import { reverseRecoveryEventCurve } from "./reverseRecoveryEventCurve";
import { rotateRecoveryEventCurveAtKnot } from "./rotateRecoveryEventCurveAtKnot";
import { sameRecoveryCurvePoint } from "./sameRecoveryCurvePoint";

describe("event curve native intervals", (): void => {
  test("admits a named straight millimetre span and preserves its native interval", (): void => {
    const line: IAutoMovieRecoveryEventCurveArc = createRecoveryEventLine([1, -2, 8], [7, -2, 8], "rail");
    const piece: IAutoMovieRecoveryEventCurvePiece = line.pieces[0]!;
    assert.equal(line.id, "rail");
    assert.equal(line.closed, false);
    assert.equal(line.pieces.length, 1);
    assert.equal(piece.width, 6);
    assert.equal(piece.source.authority, "rail.span0");
    assert.deepEqual(piece.source.endpointAuthorities, ["rail.knot0", "rail.knot1"]);
    assert.deepEqual(readRecoveryFullParentControls(piece.source), [
      [1, -2, 8], [3, -2, 8], [5, -2, 8], [7, -2, 8],
    ]);
    assert.deepEqual(evaluateRecoveryEventCurve(line, 0.5), [4, -2, 8]);
    assert.throws(() => createRecoveryEventLine([0, 0, 0], [0, 0, 0], "point"), /positive length/u);
    assert.throws(() => evaluateRecoveryEventCurve(line, -0.125), /outside the declared arc/u);
  });

  test("uses authored knot widths unless an explicit strict partition is present", (): void => {
    const fixture: IAutoMovieRecoveryEventCurveCoefficients = corner();
    assert.deepEqual(computeRecoveryEventCurveKnots(createRecoveryEventCurve(fixture)), [0, 0.25, 1]);
    const canonicalKnots: number[] = [0, 0.5, 1];
    const specified: IAutoMovieRecoveryEventCurveArc = createRecoveryEventCurve({ ...fixture, canonicalKnots });
    canonicalKnots[1] = 0.75;
    const knots: number[] = computeRecoveryEventCurveKnots(specified);
    assert.deepEqual(knots, [0, 0.5, 1]);
    knots[1] = 0.25;
    assert.deepEqual(specified.canonicalKnots, [0, 0.5, 1]);
    assert.throws(
      () => createRecoveryEventCurve({ ...fixture, canonicalKnots: [0, 0, 1] }),
      /strictly increasing/u,
    );
    assert.throws(
      () => createRecoveryEventCurve({ ...fixture, phaseIntervals: [1, 0] }),
      /positive phase width/u,
    );
  });

  test("retains the two original interval occurrences of a restriction across a knot", (): void => {
    const arc: IAutoMovieRecoveryEventCurveArc = createRecoveryEventCurve(corner());
    const restricted: IAutoMovieRecoveryEventCurveArc = restrictRecoveryEventCurve(arc, 0.125, 0.625);
    assert.equal(restricted.closed, false);
    assert.deepEqual(restricted.pieces.map(({ width, source }) => [width, source.authority, source.start, source.end]), [
      [0.125, "corner.span0", 0.5, 1],
      [0.375, "corner.span1", 0, 0.5],
    ]);
    assert.deepEqual(evaluateRecoveryEventCurve(restricted, 0), [0.75, 0, 0]);
    assert.deepEqual(evaluateRecoveryEventCurve(restricted, 1), [1.5, 1.5, 0]);
    assert.throws(() => restrictRecoveryEventCurve(arc, 0.5, 0.5), /increasing normalized interval/u);
    assert.throws(() => restrictRecoveryEventCurvePiece(arc, 0.125, 0.625), /crosses an undeclared native knot/u);
    const contained: IAutoMovieRecoveryEventCurvePiece = restrictRecoveryEventCurvePiece(arc, 0.25, 0.625);
    assert.deepEqual(readRecoveryEventCurveControls(contained, true), [
      [1.5, 0, 0], [1.5, 0.5, 0], [1.5, 1, 0], [1.5, 1.5, 0],
    ]);
  });

  test("reverses canonical knots and source occurrences without altering the source path", (): void => {
    const original: IAutoMovieRecoveryEventCurveArc = createRecoveryEventCurve({
      ...corner(), canonicalKnots: [0, 0.25, 1],
    });
    const reversed: IAutoMovieRecoveryEventCurveArc = reverseRecoveryEventCurve(original);
    assert.deepEqual(reversed.canonicalKnots, [0, 0.75, 1]);
    assert.deepEqual(reversed.pieces.map(({ source }) => [source.authority, source.start, source.end]), [
      ["corner.span1", 1, 0], ["corner.span0", 1, 0],
    ]);
    assert.deepEqual(readRecoveryEventCurveControls(reversed.pieces[0]!), [
      [1.5, 3, 0], [1.5, 2, 0], [1.5, 1, 0], [1.5, 0, 0],
    ]);
    assert.deepEqual(original.canonicalKnots, [0, 0.25, 1]);
    assert.deepEqual(original.pieces.map(({ source }) => [source.start, source.end]), [[0, 1], [0, 1]]);
  });

  test("moves a closed arc's phase origin only to an existing knot", (): void => {
    const fixture: IAutoMovieRecoveryEventCurveCoefficients = corner();
    const loop: IAutoMovieRecoveryEventCurveArc = createRecoveryEventCurve({
      ...fixture,
      closed: true,
      canonicalKnots: [0, 0.25, 1],
      spans: [fixture.spans[0]!, [[1.5, 0, 0], [1, 0, 0], [0.5, 0, 0], [0, 0, 0]]],
    });
    const shifted: IAutoMovieRecoveryEventCurveArc = rotateRecoveryEventCurveAtKnot(loop, 1);
    assert.equal(shifted.closed, true);
    assert.deepEqual(shifted.canonicalKnots, [0, 0.75, 1]);
    assert.deepEqual(shifted.pieces.map(({ source }) => source.authority), ["corner.span1", "corner.span0"]);
    assert.deepEqual(shifted.pieces[0]?.source.endpointAuthorities, ["corner.knot1", "corner.knot0"]);
    assert.deepEqual(evaluateRecoveryEventCurve(shifted, 0), [1.5, 0, 0]);
    assert.deepEqual(evaluateRecoveryEventCurve(shifted, 1), [1.5, 0, 0]);
    assert.throws(() => rotateRecoveryEventCurveAtKnot(loop, 2), /existing knot/u);
    assert.throws(() => rotateRecoveryEventCurveAtKnot(createRecoveryEventCurve(fixture), 1), /closed path/u);
  });

  test("compares each coordinate exactly and refuses open seams for stored periodic curves", (): void => {
    assert.equal(sameRecoveryCurvePoint([1, 2, 3], [1, 2, 3]), true);
    assert.equal(sameRecoveryCurvePoint([1, 2, 3], [1 + Number.EPSILON, 2, 3]), false);
    assert.equal(sameRecoveryCurvePoint([1, 2, 3], [1, 0, 3]), false);
    assert.equal(sameRecoveryCurvePoint([1, 2, 3], [1, 2, 4]), false);
    assert.throws(() => createRecoveryEventCurve({ ...corner(), closed: true }), /conflicting seam endpoints/u);
  });
});

function corner(): IAutoMovieRecoveryEventCurveCoefficients {
  return {
    type: "cubicBezier",
    name: "corner",
    closed: false,
    unit: "mm",
    phaseUnit: "mm",
    phaseIntervals: [1, 3],
    spans: [
      [[0, 0, 0], [0.5, 0, 0], [1, 0, 0], [1.5, 0, 0]],
      [[1.5, 0, 0], [1.5, 1, 0], [1.5, 2, 0], [1.5, 3, 0]],
    ],
  };
}

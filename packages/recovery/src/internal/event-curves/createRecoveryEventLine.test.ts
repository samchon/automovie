import type {
  IAutoMovieRecoveryEventCurveArc,
  IAutoMovieRecoveryEventCurvePiece,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createRecoveryEventLine } from "./createRecoveryEventLine";

describe("createRecoveryEventLine", (): void => {
  test("admits a named straight millimetre span and preserves its native interval", (): void => {
    const line: IAutoMovieRecoveryEventCurveArc = createRecoveryEventLine([1, -2, 8], [7, -2, 8], "rail");
    const piece: IAutoMovieRecoveryEventCurvePiece = line.pieces[0]!;
    assert.equal(line.id, "rail");
    assert.equal(line.closed, false);
    assert.equal(line.pieces.length, 1);
    assert.equal(piece.width, 6);
    assert.equal(piece.source.authority, "rail.span0");
    assert.deepEqual(piece.source.endpointAuthorities, ["rail.knot0", "rail.knot1"]);
    assert.deepEqual(piece.source.curve.spans[0], [[1, -2, 8], [3, -2, 8], [5, -2, 8], [7, -2, 8]]);
  });

  test("refuses a line of zero length", (): void => {
    assert.throws(() => createRecoveryEventLine([0, 0, 0], [0, 0, 0], "point"), /positive length/u);
    assert.throws(() => createRecoveryEventLine([1, 2, 3], [1, 2, 3], "point"), /positive length/u);
  });
});

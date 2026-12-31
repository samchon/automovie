import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { SAME } from "./SAME";
import { fitRows } from "./fitRows";

describe("Rigid rows at a change of speed", (): void => {
  test("equal positions cannot hide an interior velocity on unequal intervals", (): void => {
    const rows = [0, 3, 0].map((rate) => Float64Array.of(2, rate));
    const { times, pieces } = fitRows([0, 0.25, 1], rows, (_found, _row, error) => error[0] <= 0.001);
    assert.deepEqual(times, Float64Array.of(0, 0.25, 1));
    // The midpoint weights of the two tangents are h/8 and -h/8.
    assert.equal(AutoMovieGeometryCubicPieceOperations.cubicValue(pieces[0], 0, 0.125), 2 - 3 * 0.25 / 8);
    assert.equal(AutoMovieGeometryCubicPieceOperations.cubicValue(pieces[1], 0, 0.375), 2 + 3 * 0.75 / 8);
  });

  test("one impact row ends both neighbouring fits without probing through the impact", (): void => {
    for (const count of [8, 16]) {
      const seconds = Array.from({ length: count + 1 }, (_, i) => i / count);
      const rows = seconds.map((second) => Float64Array.of(second, 1));
      const impacts = new Set([0.25, 0.75]);
      let probes: number = 0;
      const { times, pieces } = fitRows(seconds, rows, (found, row) => {
        ++probes;
        return found[0] === row[0];
      }, impacts);
      assert.deepEqual(times, Float64Array.of(0, 0.25, 0.75, 1));
      assert.ok(probes <= count - 3);
      for (const [i, piece] of pieces.entries()) {
        assert.equal(AutoMovieGeometryCubicPieceOperations.cubicValue(piece, 0, 0), times[i]);
        assert.equal(AutoMovieGeometryCubicPieceOperations.cubicRate(piece, 0, 0), 1);
      }
    }
  });

  test("a stationary prefix ends on the incoming row and every distinct interval remains readable", (): void => {
    for (const width of [0.125, 2 * SAME])
      for (const origin of [0, 0.8024038765061041, -7.125]) {
        const start: number = 0.5;
        const end: number = start + width;
        const seconds: number[] = [0, 0.25, start, start, end, end, 1];
        const stationary = (value: number): Float64Array => Float64Array.of(value, 0);
        const rows: Float64Array[] = [
          stationary(origin), stationary(origin), stationary(origin),
          Float64Array.of(origin, 1), Float64Array.of(origin + width, 1),
          stationary(origin + width), stationary(origin + width),
        ];
        const { times, pieces } = fitRows(seconds, rows, (found, row) => found[0] === row[0]);
        assert.deepEqual(times, Float64Array.of(0, start, end, 1));
        assert.equal(pieces.length, 3);
        for (const fraction of [0, 0.5, 1]) {
          assert.equal(AutoMovieGeometryCubicPieceOperations.cubicValue(pieces[0], 0, start * fraction), origin);
          assert.equal(AutoMovieGeometryCubicPieceOperations.cubicRate(pieces[0], 0, start * fraction), 0);
          assert.equal(AutoMovieGeometryCubicPieceOperations.cubicValue(pieces[1], 0, width * fraction), origin + width * fraction);
          assert.equal(AutoMovieGeometryCubicPieceOperations.cubicRate(pieces[1], 0, width * fraction), 1);
          assert.equal(AutoMovieGeometryCubicPieceOperations.cubicValue(pieces[2], 0, (1 - end) * fraction), origin + width);
          assert.equal(AutoMovieGeometryCubicPieceOperations.cubicRate(pieces[2], 0, (1 - end) * fraction), 0);
        }
      }
  });

  test("a nonzero incoming rate affects the prefix independently of the rebound", (): void => {
    const meet: number = 0.5;
    const incoming: number = 1 / 65536;
    for (const outgoing of [-2, 0, 3]) {
      const rows: Float64Array[] = [
        Float64Array.of(1, 0), Float64Array.of(1, incoming),
        Float64Array.of(1, outgoing), Float64Array.of(1 + outgoing * meet, outgoing),
      ];
      const { pieces } = fitRows([0, meet, meet, 1], rows, (found, row) => found[0] === row[0]);
      assert.equal(AutoMovieGeometryCubicPieceOperations.cubicValue(pieces[0], 0, meet / 2), 1 - incoming * meet / 8);
      assert.equal(AutoMovieGeometryCubicPieceOperations.cubicRate(pieces[0], 0, meet), incoming);
      assert.equal(AutoMovieGeometryCubicPieceOperations.cubicRate(pieces[1], 0, 0), outgoing);
    }
  });
});

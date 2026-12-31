import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieRecoveryEventCurve } from "../../index";
import type { IAutoMovieRecoveryEventCurveArc } from "../contracts";

import { createRecoveryEventLine } from "./createRecoveryEventLine";
import { evaluateRecoveryEventCurve } from "./evaluateRecoveryEventCurve";

describe("evaluateRecoveryEventCurve", (): void => {
  test("partitions once and retains the earlier endpoint at every interior knot", (): void => {
    for (const count of [8, 16]) {
      const widths = new Array<number>(count).fill(0);
      const arc: IAutoMovieRecoveryEventCurveArc = {
        id: "segments", closed: false,
        pieces: Array.from({ length: count }, (_, i) => ({
          ...createRecoveryEventLine([0, i, 0], [3, i, 0], `rail-${i}`).pieces[0]!,
          get width(): number { ++widths[i]!; return 3; },
        })),
      };
      const read = AutoMovieRecoveryEventCurve.evaluate(arc);
      const snapshot = widths.slice();
      arc.pieces.reverse();
      for (const i of [count, 0, ...widths.keys(), 1, count - 1]) {
        assert.deepEqual(read(i / count), i === 0 ? [0, 0, 0] : [3, i - 1, 0]);
        if (i < count) assert.deepEqual(read((i + 0.5) / count), [1.5, i, 0]);
      }
      assert.ok(widths.every((n) => n <= 4), widths.join());
      assert.deepEqual(widths, snapshot);
      assert.throws(() => read(NaN), /outside the declared arc/u);
      assert.throws(() => read(1.1), /outside the declared arc/u);
    }
  });

  test("evaluates a normalized parameter and refuses one outside the arc", (): void => {
    const line: IAutoMovieRecoveryEventCurveArc = createRecoveryEventLine([1, -2, 8], [7, -2, 8], "rail");
    assert.deepEqual(evaluateRecoveryEventCurve(line, 0), [1, -2, 8]);
    assert.deepEqual(evaluateRecoveryEventCurve(line, 0.5), [4, -2, 8]);
    assert.deepEqual(evaluateRecoveryEventCurve(line, 1), [7, -2, 8]);
    assert.throws(() => evaluateRecoveryEventCurve(line, -0.125), /outside the declared arc/u);
  });
});

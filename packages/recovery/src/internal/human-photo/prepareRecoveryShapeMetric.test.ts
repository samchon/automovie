import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareRecoveryShapeMetric } from "./prepareRecoveryShapeMetric";

describe("prepareRecoveryShapeMetric", () => {
  test("matches explicit vertex-space L2 distance and norm to float64 precision", () => {
    const rows = 12;
    const cols = 4;
    const basis = new Float64Array(rows * cols);
    for (let r = 0; r < rows; ++r) {
      for (let c = 0; c < cols; ++c) {
        basis[r * cols + c] =
          Math.sin((r + 1) * (c + 2) * 0.7) + 1e-4 * (r - c);
      }
    }
    const metric = prepareRecoveryShapeMetric(basis, rows, cols);
    const a = [0.4, -1.2, 0.75, 2.1];
    const b = [-0.3, 0.5, -0.1, 0.9];
    const diff = a.map((v, i) => v - b[i]!);

    let vertexSq = 0;
    for (let r = 0; r < rows; ++r) {
      let s = 0;
      for (let c = 0; c < cols; ++c) s += basis[r * cols + c]! * diff[c]!;
      vertexSq += s * s;
    }
    const expected = Math.sqrt(vertexSq);

    assert.ok(Math.abs(metric.distance(a, b) - expected) <= 1e-12);
    assert.ok(Math.abs(metric.norm(diff) - expected) <= 1e-12);
    assert.equal(metric.distance(a, a), 0);
  });

  test("rejects mismatched parameter vector lengths", () => {
    const metric = prepareRecoveryShapeMetric(new Float64Array([1, 0, 0, 1]), 2, 2);
    assert.throws(() => metric.norm([1]), RangeError);
    assert.throws(() => metric.distance([1, 2], [1]), RangeError);
  });
});

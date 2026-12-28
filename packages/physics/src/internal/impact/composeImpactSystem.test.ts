import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IImpactShare } from "./IImpactShare";
import { composeImpactSystem } from "./composeImpactSystem";

describe("composeImpactSystem", (): void => {
  test("computes symmetric responsive off-diagonals once and matches full dot products", (): void => {
    const rowCount: number = 12;
    const dim: number = 6;
    let movedReads: number = 0;
    const rows: readonly (readonly IImpactShare[])[] = Array.from({ length: rowCount }, (_, i) => {
      const rawRead: Float64Array = Float64Array.from({ length: dim }, (_, k) => (i + 1) * 0.1 + k * 0.05);
      // Diagonal M^{-1} = 0.5 I so moved = 0.5 * read.
      const rawMoved: Float64Array = Float64Array.from(rawRead, (v) => 0.5 * v);
      const moved: Float64Array = new Proxy(rawMoved, {
        get: (target, prop, _receiver) => {
          if (typeof prop === "string" && /^\d+$/.test(prop)) ++movedReads;
          const val: unknown = Reflect.get(target, prop, target);
          return typeof val === "function" ? val.bind(target) : val;
        },
      });
      return [{ body: 0, read: rawRead, moved, speed: i * 0.25 }];
    });
    const sys = composeImpactSystem(rows);
    for (let l: number = 0; l < rowCount; ++l)
      for (let k: number = 0; k < rowCount; ++k) {
        let expected: number = 0;
        for (let d: number = 0; d < dim; ++d)
          expected += rows[l]![0]!.read[d]! * (0.5 * rows[k]![0]!.read[d]!);
        assert.ok(Math.abs(sys.inverse[l * rowCount + k]! - expected) < 1e-12);
      }
    // Full N^2 loop reads `moved` N^2 * dim = 144 * 6 = 864 times; symmetric upper-triangle reads N*(N+1)/2 * dim = 468.
    const upperReads: number = ((rowCount * (rowCount + 1)) / 2) * dim;
    assert.equal(movedReads, upperReads, `expected ${upperReads} moved reads, got ${movedReads}`);
  });
});

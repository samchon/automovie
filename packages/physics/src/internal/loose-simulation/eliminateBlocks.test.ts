import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { eliminateBlocks } from "./eliminateBlocks";
import { prepareElimination } from "./prepareElimination";

describe("Flat-table sparse block elimination", (): void => {
  test("solves asymmetric coupled block systems identically with reusable scratch", (): void => {
    // 3 nodes of sizes [3, 2, 3], coupled (0,1), (1,2), (0,2) with a constraint node at index 1.
    const sizes: readonly number[] = [3, 2, 3];
    const conditions: readonly boolean[] = [false, true, false];
    const joints: readonly (readonly [number, number])[] = [[0, 1], [1, 2], [0, 2]];
    const elim = prepareElimination(sizes, conditions, joints);
    assert.ok(elim.diagOffsets && elim.laterStarts && elim.laterNodes && elim.laterSide && elim.laterTop && elim.schurDest);

    const n: number = elim.unknowns;
    const dense: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
    const fillBlock = (rowNode: number, colNode: number, data: readonly number[]): void => {
      const r0: number = elim.starts[rowNode]!;
      const c0: number = elim.starts[colNode]!;
      const h: number = sizes[rowNode]!;
      const w: number = sizes[colNode]!;
      for (let r: number = 0; r < h; ++r)
        for (let c: number = 0; c < w; ++c)
          dense[r0 + r]![c0 + c] = data[r * w + c]!;
    };
    fillBlock(0, 0, [5, 0.2, -0.1, 0.1, 4, 0.3, -0.2, 0.2, 6]);
    fillBlock(1, 1, [0.5, 0.05, -0.05, 0.4]);
    fillBlock(2, 2, [4.5, -0.1, 0.2, 0.15, 5.5, -0.2, 0.1, 0.3, 3.5]);
    fillBlock(0, 1, [1, 0, 0, 1, -0.5, 0.5]);
    fillBlock(1, 0, [1.2, -0.1, -0.4, 0.1, 0.9, 0.6]);
    fillBlock(1, 2, [-0.8, 0.2, 0.1, 0.3, -0.9, 0.4]);
    fillBlock(2, 1, [-0.7, 0.3, 0.2, -1.0, 0.15, 0.35]);
    fillBlock(0, 2, [0.2, 0, -0.1, 0, 0.3, 0.1, -0.05, 0.1, 0.25]);
    fillBlock(2, 0, [0.1, 0.05, 0, -0.05, 0.2, 0.05, 0.05, -0.1, 0.15]);

    const xTrue: Float64Array = Float64Array.of(1.5, -0.75, 2.25, -1.0, 0.5, 0.8, -1.2, 0.4);
    const rhs: Float64Array = new Float64Array(n);
    for (let r: number = 0; r < n; ++r) {
      let sum: number = 0;
      for (let c: number = 0; c < n; ++c) sum += dense[r]![c]! * xTrue[c]!;
      rhs[r] = sum;
    }

    const packValues = (): Float64Array => {
      const values: Float64Array = new Float64Array(elim.numbers);
      for (let rNode: number = 0; rNode < sizes.length; ++rNode) {
        for (let cNode: number = 0; cNode < sizes.length; ++cNode) {
          const offset: number | undefined = elim.offsets.get(rNode * sizes.length + cNode);
          if (offset === undefined) continue;
          const r0: number = elim.starts[rNode]!;
          const c0: number = elim.starts[cNode]!;
          const h: number = sizes[rNode]!;
          const w: number = sizes[cNode]!;
          for (let r: number = 0; r < h; ++r)
            for (let c: number = 0; c < w; ++c)
              values[offset + r * w + c] = dense[r0 + r]![c0 + c]!;
        }
      }
      return values;
    };

    const scratch: Float64Array = new Float64Array(elim.maxBlock ?? 9);
    const solFast: Float64Array = rhs.slice();
    assert.equal(eliminateBlocks(elim, packValues(), solFast, scratch), true);
    for (let i: number = 0; i < n; ++i)
      assert.ok(Math.abs(solFast[i]! - xTrue[i]!) < 1e-12, `fast[${i}]: ${solFast[i]} vs ${xTrue[i]}`);

    // Fallback Map path (when flat tables omitted) must match identically.
    const solFallback: Float64Array = rhs.slice();
    const mapOnly = {
      sizes: elim.sizes,
      starts: elim.starts,
      unknowns: elim.unknowns,
      order: elim.order,
      later: elim.later,
      offsets: elim.offsets,
      numbers: elim.numbers,
      work: elim.work,
    };
    assert.equal(eliminateBlocks(mapOnly, packValues(), solFallback), true);
    for (let i: number = 0; i < n; ++i)
      assert.ok(Math.abs(solFast[i]! - solFallback[i]!) < 1e-13, `parity[${i}]: ${solFast[i]} vs ${solFallback[i]}`);
  });
});

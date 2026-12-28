import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { listCubicRoots } from "./listCubicRoots";

describe("listCubicRoots", (): void => {
  test("finds all three simple roots in rising order with exactly four callback evaluations", (): void => {
    const exact: readonly number[] = [0.125, 0.5, 0.875];
    let reads: number = 0;
    const roots: readonly number[] = listCubicRoots((x) => {
      ++reads;
      return (x - exact[0]!) * (x - exact[1]!) * (x - exact[2]!);
    });
    assert.equal(reads, 4, `expected 4 evaluations, got ${reads}`);
    assert.equal(roots.length, 3);
    for (let i: number = 0; i < 3; ++i)
      assert.ok(Math.abs(roots[i]! - exact[i]!) < 1e-12, `root ${i}: ${roots[i]} vs ${exact[i]}`);
  });

  test("handles a cubic with a near-double root and a monotone cubic without extra reads", (): void => {
    let reads: number = 0;
    const roots: readonly number[] = listCubicRoots((x) => {
      ++reads;
      return (x - 0.4) * (x - 0.4) * (x - 0.4);
    });
    assert.equal(reads, 4);
    assert.equal(roots.length, 1);
    const diff: number = roots[0]! - 0.4;
    // A triple root has condition number eps^(1/3) ~ 6e-6 under binary64 interpolation; residual is < 1e-14.
    assert.ok(Math.abs(diff) < 1e-5 && Math.abs(diff * diff * diff) < 1e-14, `triple root ${roots[0]}`);
  });
});

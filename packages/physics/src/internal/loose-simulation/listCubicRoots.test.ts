import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { listCubicRoots } from "./listCubicRoots";
import { solveCubicBetween } from "./solveCubicBetween";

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

  test("P5: solveCubicBetween solves monotone, triple-root, three-root, and degenerate cubics in closed form", (): void => {
    // Exact triple root (x - 0.4)^3 = x^3 - 1.2 x^2 + 0.48 x - 0.064:
    // Newton converges linearly at rate 2/3 and stalls ~1e-5 away, whereas Cardano hits 0.4 to < 1e-13 in 0 loops.
    const triple: number = solveCubicBetween([-0.064, 0.48, -1.2, 1], 0, 1, 1e-12);
    assert.ok(Math.abs(triple - 0.4) < 1e-13, `P5: triple root error ${Math.abs(triple - 0.4)} (got ${triple})`);

    // Strictly monotone depressed cubic x^3 + x - 1 = 0 on [0, 1].
    const mono: number = solveCubicBetween([-1, 1, 0, 1], 0, 1, 1e-12);
    assert.ok(Math.abs(mono * mono * mono + mono - 1) < 1e-14, `monotone root residual at ${mono}`);

    // Three-root cubic (x - 0.2)(x - 0.5)(x - 0.8) = x^3 - 1.5 x^2 + 0.66 x - 0.08.
    assert.ok(Math.abs(solveCubicBetween([-0.08, 0.66, -1.5, 1], 0, 0.35, 1e-12) - 0.2) < 1e-13);
    assert.ok(Math.abs(solveCubicBetween([-0.08, 0.66, -1.5, 1], 0.35, 0.65, 1e-12) - 0.5) < 1e-13);
    assert.ok(Math.abs(solveCubicBetween([-0.08, 0.66, -1.5, 1], 0.65, 1, 1e-12) - 0.8) < 1e-13);

    // Quadratic (cube === 0) and linear (cube === 0, square === 0).
    assert.ok(Math.abs(solveCubicBetween([-0.25, 0, 1, 0], 0, 1, 1e-12) - 0.5) < 1e-14);
    assert.ok(Math.abs(solveCubicBetween([-0.3, 1, 0, 0], 0, 1, 1e-12) - 0.3) < 1e-14);
  });
});

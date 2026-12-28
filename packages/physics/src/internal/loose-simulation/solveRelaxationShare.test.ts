import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { solveRelaxationShare } from "./solveRelaxationShare";

describe("solveRelaxationShare", () => {
  test("solves piecewise-linear unilateral contact kinks exactly in a single pass", () => {
    // 5 unilateral contacts with distinct kinks at s = 0.2, 0.4, 0.6, 0.75, 0.9.
    // Exact root of slants + s*curves + slant(s) = 0 lies in (0.4, 0.6).
    const count: number = 5;
    const evens: Uint8Array = new Uint8Array(count);
    const mosts: Float64Array = new Float64Array(count);
    const rawWas: Float64Array = new Float64Array(4 * count);
    const tells: Float64Array = new Float64Array(4 * count);
    const specs: readonly (readonly [number, number])[] = [
      [-1, 4], // kink at 0.2, turns ON
      [-2, 3], // kink at 0.4, turns ON
      [3, -2], // kink at 0.6, turns OFF
      [-3, 1], // kink at 0.75, turns ON
      [-9, 1], // kink at 0.9, turns ON
    ];
    specs.forEach(([w, t], g) => {
      rawWas[4 * g] = w;
      tells[4 * g] = t;
    });
    const slants: number = -25;
    const curves: number = 10;
    const tight: number = 2;

    let was0Reads: number = 0;
    const watchedWas: ArrayLike<number> = new Proxy(rawWas, {
      get(target: Float64Array, prop: string | symbol): unknown {
        if (prop === "0") ++was0Reads;
        return Reflect.get(target, prop, target);
      },
    });
    const share: number = solveRelaxationShare(
      slants,
      curves,
      tight,
      count,
      evens,
      mosts,
      watchedWas,
      tells,
    );
    // Single pass reads was[0] once (old 10-step bisection read it 10 times).
    assert.equal(was0Reads, 1);

    // Independently evaluate derivative at the returned share and verify f(share) = 0.
    const derivativeAt = (s: number): number => {
      let sum: number = 0;
      for (let g: number = 0; g < count; ++g) {
        const w: number = rawWas[4 * g]!;
        const m: number = tells[4 * g]! - w;
        const p: number = w + s * m;
        if (p > 0) sum += p * m;
      }
      return slants + s * curves + sum / tight;
    };
    assert.ok(share > 0.75 && share < 0.9, `share=${share}`);
    assert.ok(Math.abs(derivativeAt(share)) < 1e-12, `f(${share})=${derivativeAt(share)}`);
  });

  test("converges on smooth sliding friction contacts in fewer evaluations than bisection", () => {
    const count: number = 2;
    const evens: Uint8Array = new Uint8Array([0, 1]);
    const mosts: Float64Array = new Float64Array([1.5, 0.8]);
    const rawWas: Float64Array = new Float64Array([
      -0.5, -2.0, 0.3, 0.0,
      1.0, 0.2, -1.2, 0.1,
    ]);
    const tells: Float64Array = new Float64Array([
      2.5, 3.0, 1.5, 0.2,
      2.0, 2.2, 1.8, -0.4,
    ]);
    const slants: number = -4;
    const curves: number = 5;
    const tight: number = 2;

    let evals: number = 0;
    const watchedWas: ArrayLike<number> = new Proxy(rawWas, {
      get(target: Float64Array, prop: string | symbol): unknown {
        if (prop === "0") ++evals;
        return Reflect.get(target, prop, target);
      },
    });
    const share: number = solveRelaxationShare(
      slants,
      curves,
      tight,
      count,
      evens,
      mosts,
      watchedWas,
      tells,
    );
    // Safeguarded Newton-secant needs far fewer evaluations than 10 fixed bisections
    // (1 read of was[0] per evalAt call -> <= 7 evaluations vs 10 for bisection).
    assert.ok(evals <= 7, `evals=${evals}`);
    assert.ok(share > 0 && share < 1, `share=${share}`);

    const fAt = (s: number): number => {
      let sum: number = 0;
      for (let g: number = 0; g < count; ++g) {
        const at: number = 4 * g;
        const m: number = tells[at]! - rawWas[at]!;
        const p: number = rawWas[at]! + s * m;
        if (p > 0 || evens[g] === 1) sum += p * m;
        const a: number = tells[at + 1]! - rawWas[at + 1]!;
        const b: number = tells[at + 2]! - rawWas[at + 2]!;
        const c: number = tells[at + 3]! - rawWas[at + 3]!;
        const x: number = rawWas[at + 1]! + s * a;
        const y: number = rawWas[at + 2]! + s * b;
        const z: number = rawWas[at + 3]! + s * c;
        const len: number = Math.sqrt(x * x + y * y + z * z);
        sum += (len > mosts[g]! ? mosts[g]! / len : 1) * (x * a + y * b + z * c);
      }
      return slants + s * curves + sum / tight;
    };
    assert.ok(fAt(share) >= -1e-9, `f(${share})=${fAt(share)}`);
    assert.ok(fAt(Math.max(0, share - 1 / 1024)) <= 1e-9, `f(share-1/1024)=${fAt(Math.max(0, share - 1 / 1024))}`);
  });
});

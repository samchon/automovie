import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readPrincipal } from "./readPrincipal";

describe("readPrincipal", (): void => {
  test("reconstructs a rotated symmetric 3x3 tensor and preserves orthogonality", (): void => {
    // Symmetric matrix with eigenvalues 1, 2, 4 rotated by an orthogonal matrix.
    const a: readonly number[] = [
      2.5, 0.75, -0.5,
      0.75, 2.0, 0.85,
      -0.5, 0.85, 2.5,
    ];
    const { values, axes } = readPrincipal(a);
    // Reconstruct Q * diag(values) * Q^T and check against input.
    for (let r: number = 0; r < 3; ++r)
      for (let c: number = 0; c < 3; ++c) {
        let sum: number = 0;
        for (let k: number = 0; k < 3; ++k)
          sum += axes[3 * r + k]! * values[k]! * axes[3 * c + k]!;
        assert.ok(Math.abs(sum - a[3 * r + c]!) < 1e-9, `(${r},${c}): ${sum} vs ${a[3 * r + c]}`);
      }
    // Columns of axes are orthonormal.
    for (let i: number = 0; i < 3; ++i)
      for (let j: number = 0; j < 3; ++j) {
        let dot: number = 0;
        for (let r: number = 0; r < 3; ++r) dot += axes[3 * r + i]! * axes[3 * r + j]!;
        assert.ok(Math.abs(dot - (i === j ? 1 : 0)) < 1e-12);
      }
  });

  test("treats a nearly diagonal tensor identically to a diagonal one without rotating", (): void => {
    const nearly: readonly number[] = [
      3, 1e-12, -2e-12,
      1e-12, 2, 1e-12,
      -2e-12, 1e-12, 1,
    ];
    const { values, axes } = readPrincipal(nearly);
    assert.deepEqual(values, [3, 2, 1]);
    assert.deepEqual(Array.from(axes), [1, 0, 0, 0, 1, 0, 0, 0, 1]);
  });

  test("P7: closed-form 3x3 symmetric eigensolver reads only the 6 upper-triangle entries and handles distinct, repeated, and isotropic tensors", (): void => {
    const cases: readonly (readonly number[])[] = [
      // Distinct rotated eigenvalues
      [2.5, 0.75, -0.5, 0.75, 2.0, 0.85, -0.5, 0.85, 2.5],
      // Repeated eigenvalue (1, 1, 4) rotated along (1, 1, 1)/sqrt(3): I + [1,1,1;1,1,1;1,1,1]
      [2, 1, 1, 1, 2, 1, 1, 1, 2],
      // Triple eigenvalue 5 I
      [5, 0, 0, 0, 5, 0, 0, 0, 5],
    ];
    for (const raw of cases) {
      let reads: number = 0;
      const counted = new Proxy(raw, {
        get(target, prop) {
          if (typeof prop === "string" && /^\d+$/.test(prop)) ++reads;
          return Reflect.get(target, prop, target);
        },
      });
      const { values, axes } = readPrincipal(counted);
      assert.equal(reads, 6, `P7: symmetric 3x3 eigensolver must read only 6 upper-triangle entries, got ${reads}`);
      // Reconstruction Q diag(values) Q^T === A and orthogonality Q^T Q === I.
      for (let r: number = 0; r < 3; ++r)
        for (let c: number = 0; c < 3; ++c) {
          let sum: number = 0;
          let dot: number = 0;
          for (let k: number = 0; k < 3; ++k) {
            sum += axes[3 * r + k]! * values[k]! * axes[3 * c + k]!;
            dot += axes[3 * k + r]! * axes[3 * k + c]!;
          }
          assert.ok(Math.abs(sum - raw[3 * r + c]!) < 1e-12, `reconstruct(${r},${c}): ${sum} vs ${raw[3 * r + c]}`);
          assert.ok(Math.abs(dot - (r === c ? 1 : 0)) < 1e-12, `ortho(${r},${c}): ${dot}`);
        }
    }
  });
});

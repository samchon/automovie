import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { prepareBlockSparseLdl } from "./prepareBlockSparseLdl";
import { prepareSparseLdl } from "./prepareSparseLdl";

describe("prepareBlockSparseLdl", () => {
  it("matches scalar prepareSparseLdl on general 3x3 block-sparse SPD matrices and refuses indefinite or NaN blocks", () => {
    const m: number = 8;
    const n: number = 3 * m;
    // Build a sparse SPD block graph with fill-in (a ring + cross chords).
    const blockPairs: [number, number][] = [];
    for (let k: number = 0; k < m; ++k) {
      if (k > 0) blockPairs.push([k - 1, k]);
      if (k >= 3) blockPairs.push([k - 3, k]);
      blockPairs.push([k, k]);
    }
    const bp: Int32Array = new Int32Array(m + 1);
    for (const [, col] of blockPairs) ++bp[col + 1]!;
    for (let k: number = 0; k < m; ++k) bp[k + 1]! += bp[k]!;
    const bi: Int32Array = new Int32Array(bp[m]!);
    const bx: Float64Array = new Float64Array(9 * bp[m]!);
    const nextB: Int32Array = bp.slice();
    const dense: Float64Array = new Float64Array(n * n);
    let seed: number = 0x12345678;
    const rnd = (): number => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296 - 0.5;
    };
    for (const [r, c] of blockPairs) {
      const at: number = nextB[c]!++;
      bi[at] = r;
      const base: number = 9 * at;
      if (r === c) {
        for (let a: number = 0; a < 3; ++a)
          for (let b: number = 0; b <= a; ++b) {
            const val: number = a === b ? 8 + rnd() : 0.3 * rnd();
            bx[base + 3 * a + b] = val;
            bx[base + 3 * b + a] = val;
            dense[(3 * r + a) * n + 3 * c + b] = val;
            dense[(3 * r + b) * n + 3 * c + a] = val;
          }
      } else {
        for (let a: number = 0; a < 3; ++a)
          for (let b: number = 0; b < 3; ++b) {
            const val: number = 0.4 * rnd();
            bx[base + 3 * a + b] = val;
            dense[(3 * r + a) * n + 3 * c + b] = val;
            dense[(3 * c + b) * n + 3 * r + a] = val;
          }
      }
    }

    // Build equivalent scalar upper-triangle CSC for prepareSparseLdl.
    const ap: Int32Array = new Int32Array(n + 1);
    for (let col: number = 0; col < n; ++col)
      for (let row: number = 0; row <= col; ++row)
        if (dense[row * n + col] !== 0 || row === col) ++ap[col + 1]!;
    for (let col: number = 0; col < n; ++col) ap[col + 1]! += ap[col]!;
    const ai: Int32Array = new Int32Array(ap[n]!);
    const ax: Float64Array = new Float64Array(ap[n]!);
    let w: number = 0;
    for (let col: number = 0; col < n; ++col)
      for (let row: number = 0; row <= col; ++row)
        if (dense[row * n + col] !== 0 || row === col) {
          ai[w] = row;
          ax[w] = dense[row * n + col]!;
          ++w;
        }

    const blockLdl = prepareBlockSparseLdl(m, bp, bi);
    const scalarLdl = prepareSparseLdl(n, ap, ai);
    assert.ok(blockLdl.factor(bx));
    assert.ok(scalarLdl.factor(ax));

    const rhs: Float64Array = Float64Array.from({ length: n }, (_, i) => Math.sin(3 * i + 1));
    const xb: Float64Array = rhs.slice();
    const xs: Float64Array = rhs.slice();
    blockLdl.solve(xb);
    scalarLdl.solve(xs);
    for (let i: number = 0; i < n; ++i)
      assert.ok(nclose(xb[i]!, xs[i]!, 1e-13), `index ${i}: ${xb[i]} vs ${xs[i]}`);

    // Indefinite diagonal entry must be rejected.
    const bad: Float64Array = bx.slice();
    bad[9 * (bp[m]! - 1) + 4] = -5;
    assert.equal(blockLdl.factor(bad), false);

    // NaN diagonal entry must be rejected.
    const nanBx: Float64Array = bx.slice();
    nanBx[9 * (bp[m]! - 1)] = NaN;
    assert.equal(blockLdl.factor(nanBx), false);

    // Subsequent valid factor still succeeds cleanly.
    assert.ok(blockLdl.factor(bx));
    const xb2: Float64Array = rhs.slice();
    blockLdl.solve(xb2);
    assert.deepEqual(xb2, xb);
  });
});

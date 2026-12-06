import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { subsurfaceTable } from "./subsurfaceTable";

/**
 * max(0, cos) convolved with a Gaussian of deviation `s` wrapped around the
 * circle, by composite Simpson quadrature over seven images: an independent
 * reference for one table entry.
 */
function blurredCosine(cosine: number, s: number): number {
  const theta: number = Math.acos(cosine);
  const n: number = 20000;
  let sum: number = 0;
  let weight: number = 0;
  for (let k: number = 0; k <= n; ++k) {
    const x: number = -Math.PI + (k / n) * 2 * Math.PI;
    const c: number = k === 0 || k === n ? 1 : k % 2 === 1 ? 4 : 2;
    let w: number = 0;
    for (let wrap: number = -3; wrap <= 3; ++wrap) w += Math.exp(-0.5 * ((x + wrap * 2 * Math.PI) / s) ** 2);
    sum += c * w * Math.max(0, Math.cos(theta + x));
    weight += c * w;
  }
  return sum / weight;
}

describe("subsurfaceTable", (): void => {
  test("matches the wrapped-Gaussian blurred cosine at the blur and cosine ends", (): void => {
    const table: number[][] = subsurfaceTable();
    for (const [j, i] of [[31, 0], [31, 63], [16, 32], [1, 10]]) {
      const s: number = (j / 31) * Math.PI;
      const cosine: number = (i / 63) * 2 - 1;
      // The table's 720-point midpoint rule errs by O(h²), h = 2π / 720, at the kinks of max(0, cos).
      assert.ok(Math.abs(table[j][i] - blurredCosine(cosine, s)) < 5e-4, `${j},${i}`);
    }
  });

  test("brightens toward the lit side in every row, as a symmetric blur of a unimodal profile does", (): void => {
    for (const row of subsurfaceTable())
      for (let i: number = 1; i < row.length; ++i) assert.ok(row[i] >= row[i - 1] - 1e-12);
  });

  test("spreads more light into the dark side and less at the peak as the blur grows", (): void => {
    const table: number[][] = subsurfaceTable();
    for (let j: number = 1; j < table.length; ++j) {
      assert.ok(table[j][0] >= table[j - 1][0]);
      assert.ok(table[j][63] < table[j - 1][63]);
    }
    assert.ok(table[31][0] > table[0][0]);
  });
});

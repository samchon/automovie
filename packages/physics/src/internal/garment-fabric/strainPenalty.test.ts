import assert from "node:assert/strict";
import { it } from "vitest";

import { addStrainTangent } from "./addStrainTangent";
import { fabricStrainLimit } from "./fabricStrainLimit";
import { strainPenalty } from "./strainPenalty";

it("constrains extension along a bias with both yarns under the limit", () => {
  const limit = fabricStrainLimit(0.5, 80, 0.02);
  const stress = new Float64Array(7);
  assert.equal(strainPenalty(limit, 1, 1, 0, stress), 0);
  assert.ok(strainPenalty(limit, 1.5, 1.5, 0.9, stress) > 0);
  assert.equal(stress[0], stress[1]);
  assert.equal(stress[0], stress[2]);
});

it("differentiates the constrained energy through rotated and repeated principal strains", () => {
  const limit = fabricStrainLimit(0.5, 80, 0.02);
  const step = 1e-6;
  for (const values of [[1.2, 0, 0, 0.8, 1.2, 0.1], [2, 0, 0, 0, 2, 0]]) {
    const local = new Float64Array(36);
    const result = evaluate(values, local);
    for (let i = 0; i < 6; ++i) {
      const plus = evaluate(values.map((v, j) => j === i ? v + step : v));
      const minus = evaluate(values.map((v, j) => j === i ? v - step : v));
      check(result.gradient[i]!, plus.energy, minus.energy);
      for (let j = 0; j < 6; ++j)
        check(local[6 * j + i]!, plus.gradient[j]!, minus.gradient[j]!);
    }
  }
  function check(actual: number, plus: number, minus: number): void {
    const expected = (plus - minus) / (2 * step);
    assert.ok(Math.abs(actual - expected) <= 1e-5 * Math.max(1, Math.abs(expected)), `analytic ${actual} vs ${expected}`);
  }
  function evaluate(values: number[], local?: Float64Array) {
    const u = Float64Array.from(values.slice(0, 3));
    const v = Float64Array.from(values.slice(3));
    const dot = (a: Float64Array, b: Float64Array): number =>
      a.reduce((sum, x, i) => sum + x * b[i]!, 0);
    const stress = new Float64Array(7);
    const energy = strainPenalty(limit, dot(u, u), dot(v, v), dot(u, v), stress);
    if (local) addStrainTangent(limit, u, v, stress, local);
    const gradient = values.map((_, i) => u[i % 3]! * stress[i < 3 ? 0 : 2]! +
      v[i % 3]! * stress[i < 3 ? 2 : 1]!);
    return { energy, gradient };
  }
});

import assert from "node:assert/strict";
import { test } from "vitest";

import type { IKronrodPoint } from "./IKronrodPoint";
import { KRONROD_RULES } from "./KRONROD_RULES";

/** A power of a number between zero and one. */
function power(base: number, degree: number): number {
  let result: number = 1;
  for (let i: number = 0; i < degree; ++i) result *= base;
  return result;
}

test("both sums of a rule are exact up to the degree of their points", (): void => {
  for (const [index, exact, rough] of [[0, 11, 5], [1, 23, 13]] as const) {
    const rule: readonly IKronrodPoint[] = KRONROD_RULES[index]!;
    for (const [share, degree] of [["weight", exact], ["rough", rough]] as const) {
      for (let n: number = 0; n <= degree; ++n) {
        const sum: number = rule.reduce((total, point) => total + point[share] * power(point.at, n), 0);
        assert.ok(Math.abs(sum - 1 / (n + 1)) < 1e-14, `${share} of rule ${index}, degree ${n}: ${sum}`);
      }
      // The next power that the symmetry of the points does not give is missed.
      const next: number = rule.reduce((total, point) => total + point[share] * power(2 * point.at - 1, degree + 1), 0);
      assert.ok(Math.abs(next - 1 / (degree + 2)) > 1e-12, `${share} of rule ${index}`);
    }
  }
});

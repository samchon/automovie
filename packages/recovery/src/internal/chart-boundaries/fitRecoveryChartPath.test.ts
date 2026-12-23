import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { requireRecoveryValue } from "../test/requireRecoveryValue";
import { fitRecoveryChartPath } from "./fitRecoveryChartPath";
import type { IRecoveryChartPath } from "./IRecoveryChartPath";

describe("fitRecoveryChartPath", (): void => {
  const policy = { name: "side", toleranceMm: 0.01, cornerDegrees: 45, maxSpans: 8 };

  test("breaks the curve at the corner and places each point by its distance", (): void => {
    // Two straight legs of 4 and 12 mm: the corner lies at a quarter of the length.
    const pointsMm: AutoMovieVector3Tuple[] = [[0, 0, 0], [1, 0, 0], [4, 0, 0], [4, 6, 0], [4, 12, 0]];
    const path: IRecoveryChartPath = requireRecoveryValue(fitRecoveryChartPath({ ...policy, pointsMm }));
    assert.equal(path.fit.curve.spans.length, path.knots.length - 1);
    assert.ok(path.knots.includes(path.parameters[2]!));
    [0, 1 / 16, 4 / 16, 10 / 16, 1].forEach((share: number, i: number): void => {
      assert.ok(Math.abs(path.parameters[i]! - share) <= 1e-12, `point ${i} at ${path.parameters[i]}`);
    });
  });

  test("refuses a repeated neighbour at its own address", (): void => {
    const refused = fitRecoveryChartPath({ ...policy, pointsMm: [[0, 0, 0], [1, 0, 0], [1, 0, 0], [2, 0, 0]] });
    assert.equal(refused.success, false);
    if (!refused.success) assert.equal(refused.errors[0]!.path, "$input.pointsMm[1]");
  });
});

import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieRecoveryChartAreaObservations } from "@automovie/interface";
import { requireRecoveryValue } from "../test/requireRecoveryValue";

import { collectRecoveryChartAreaObservations } from "./collectRecoveryChartAreaObservations";

const triangle: IAutoMovieRecoveryChartAreaObservations.IInput = {
  verticesMm: [[0, 0, 0], [4, 0, 0], [0, 2, 0]],
  triangles: [[0, 1, 2]],
  parameters: [[0, 0], [1, 0], [0, 1]],
  u: [0, 1 / 2, 1],
  v: [0, 1],
  maxObservations: 147,
};

test("clips a physical triangle at the middle knot and integrates its area and centroid", (): void => {
  const result = requireRecoveryValue(collectRecoveryChartAreaObservations(triangle));
  // The right child has half the altitude and base of the original 4 mm²
  // triangle. The left trapezoid covers the other 3 mm².
  assert.equal(result.sourceAreaMm2, 4);
  assert.equal(result.integratedAreaMm2, 4);
  assert.equal(result.children, 3);
  assert.equal(result.observations.length, 147);
  assert.equal(result.maximumRelativeAreaDiscrepancy, 0);
  let left: number = 0, right: number = 0, momentX: number = 0, momentY: number = 0;
  for (const row of result.observations) {
    assert.ok(row.weight > 0 && row.u > 0 && row.u < 1 && row.v > 0 && row.v < 1);
    assert.ok(Math.abs(row.pointMm[0] - 2 * (row.patch + row.u)) < 1e-12);
    assert.ok(Math.abs(row.pointMm[1] - 2 * row.v) < 1e-12);
    if (row.patch === 0) left += row.weight;
    else {
      assert.equal(row.patch, 1);
      right += row.weight;
    }
    momentX += row.weight * row.pointMm[0];
    momentY += row.weight * row.pointMm[1];
  }
  assert.ok(Math.abs(left - 3) < 1e-12);
  assert.ok(Math.abs(right - 1) < 1e-12);
  assert.ok(Math.abs(momentX / 4 - 4 / 3) < 1e-12);
  assert.ok(Math.abs(momentY / 4 - 2 / 3) < 1e-12);
});

test("keeps every rounded row inside the bounds of its triangle", (): void => {
  for (let i: number = 1; i <= 200; i++) {
    const x: number = 1000 + i / 7,
      z: number = i / 3;
    const result = requireRecoveryValue(collectRecoveryChartAreaObservations({
      ...triangle,
      verticesMm: [[x, 0, z], [x + 4, 0, z], [x, 2, z]],
      u: [0, 1 / 3, 1],
      maxObservations: undefined,
    }));
    for (const { pointMm } of result.observations) {
      assert.equal(pointMm[2], z);
      assert.ok(pointMm[0] >= x && pointMm[0] <= x + 4);
    }
  }
});

test("integrates without a limit or a slope where these have no meaning", (): void => {
  const plain = requireRecoveryValue(collectRecoveryChartAreaObservations({ ...triangle, maxObservations: undefined }));
  const told = collectRecoveryChartAreaObservations({ ...triangle, maxObservations: 48, physicalGradientLengthMm: -1 });
  assert.ok(!told.success);
  assert.deepEqual(told.value, plain);
  assert.deepEqual(told.errors.map((finding) => finding.path), ["$input.maxObservations", "$input.physicalGradientLengthMm"]);
});

test("refuses the first child that would exceed the row budget and rejects reversed UV winding", (): void => {
  const limited = collectRecoveryChartAreaObservations({ ...triangle, maxObservations: 146 });
  assert.equal(limited.success, false);
  assert.match(limited.errors[0]!.reason, /area-observation budget exhausted/u);
  assert.deepEqual([limited.value?.observations.length, limited.value?.integratedAreaMm2], [98, 3]);
  const unlimited = requireRecoveryValue(collectRecoveryChartAreaObservations({ ...triangle, maxObservations: undefined }));
  assert.equal(unlimited.observations.length, 147);
  const reversed = collectRecoveryChartAreaObservations({ ...triangle, triangles: [[0, 2, 1]] });
  assert.equal(reversed.success, false);
  assert.match(reversed.errors[0]!.reason, /UV and physical source triangles/u);
  assert.equal(reversed.value, null);
});

import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieRecoveryChartAreaObservations } from "../contracts";
import { requireRecoveryValue } from "../test/requireRecoveryValue";

import { collectRecoveryChartAreaObservations } from "./collectRecoveryChartAreaObservations";
import type { IRecoveryChartAreaPart } from "./IRecoveryChartAreaPart";

const triangle: IAutoMovieRecoveryChartAreaObservations.IInput = {
  verticesMm: [[0, 0, 0], [4, 0, 0], [0, 2, 0]],
  triangles: [[0, 1, 2]],
  parameters: [[0, 0], [1, 0], [0, 1]],
  u: [0, 1 / 2, 1],
  v: [0, 1],
  maxObservations: 147,
};

for (const count of [128, 256])
  test(`checks ${count} horizontal strips once across vertical cuts`, (): void => {
    type Bounds = [number, number, number, number];
    let reads: number = 0;
    const rectangles: Bounds[] = Array.from(
      { length: count },
      (_, i): Bounds => [i / count, (i + 1) / count, 0, 0.5],
    );
    for (let i: number = 0; i < count; ++i)
      rectangles.push(new Proxy<Bounds>(
        [0, 1, 0.5 + i / (2 * count), 0.5 + (i + 1) / (2 * count)],
        {
          get(target, key, receiver): unknown {
            if (key === "2") ++reads;
            return Reflect.get(target, key, receiver);
          },
        },
      ));
    const source = {
      ...triangle,
      parameters: [[0, 0], [1 / count, 0], [0, 0.5]],
    };
    const value = requireRecoveryValue(
      collectRecoveryChartAreaObservations({ ...source, rectangles }),
    );
    const plain = requireRecoveryValue(collectRecoveryChartAreaObservations({
      ...triangle,
      u: [0, 1],
    }));
    assert.deepEqual(value, plain);
    // Includes the spatial index's bounds and centre comparisons at each level.
    assert.ok(reads <= 12 * count * Math.log2(count), `${reads} strip reads`);
  });

test("reports the first broken stripe and its original interval pair", (): void => {
  for (const start of [0.25, 0.75]) {
    const result = collectRecoveryChartAreaObservations({
      ...triangle,
      rectangles: [[0, 0.25, 0, 1], [0.25, 1, 0, 0.5], [0.25, 0.75, start, 1]],
    });
    assert.ok(!result.success);
    assert.equal(result.errors[0]!.path, "$input.rectangles");
    assert.deepEqual(result.errors[0]!.value, {
      u: [0.25, 0.75], prior: 0.5, current: start,
    });
  }
});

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

test("keeps the rows of a triangle on a rectangle while the rectangle stays", (): void => {
  type Bounds = [number, number, number, number];
  const retained: IRecoveryChartAreaPart.Retained = new Map();
  const whole: Bounds[] = [[0, 0.5, 0, 1], [0.5, 1, 0, 1]];
  const split: Bounds[] = [[0, 0.5, 0, 0.5], [0, 0.5, 0.5, 1], [0.5, 1, 0, 1]];
  const input = { ...triangle, maxObservations: undefined };
  const first = requireRecoveryValue(collectRecoveryChartAreaObservations({ ...input, rectangles: whole }, retained));
  assert.equal(retained.size, 2);

  // Dividing the left cell moves the right one to another patch number.
  const second = requireRecoveryValue(collectRecoveryChartAreaObservations({ ...input, rectangles: split }, retained));
  assert.deepEqual(second, requireRecoveryValue(collectRecoveryChartAreaObservations({ ...input, rectangles: split })));
  const before = first.observations.filter(({ patch }) => patch === 1);
  const after = second.observations.filter(({ patch }) => patch === 2);
  assert.equal(after.length, before.length);
  after.forEach((row, index) => assert.equal(row.pointMm, before[index]!.pointMm));
  assert.deepEqual([...retained.keys()].sort(), ["0,0.5,0,0.5", "0,0.5,0.5,1", "0.5,1,0,1"]);

  // Nothing moved, so every row is the one that was kept or its renumbered copy.
  const third = requireRecoveryValue(collectRecoveryChartAreaObservations({ ...input, rectangles: split }, retained));
  third.observations.forEach((row, index) => assert.equal(row.pointMm, second.observations[index]!.pointMm));

  // A budget refuses kept rows where it refuses integrated ones.
  const limited = { ...triangle, rectangles: split, maxObservations: 98 };
  assert.deepEqual(
    collectRecoveryChartAreaObservations(limited, retained),
    collectRecoveryChartAreaObservations(limited),
  );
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

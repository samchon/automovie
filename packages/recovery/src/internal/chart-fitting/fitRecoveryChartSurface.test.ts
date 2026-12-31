import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieRecoveryChartSurface } from "../contracts";
import { requireRecoveryValue } from "../test/requireRecoveryValue";
import { fitRecoveryChartSurface } from "./fitRecoveryChartSurface";

type Input = IAutoMovieRecoveryChartSurface.IFitInput;
const square: Input = {
  name: "planar square",
  verticesMm: [[0, 0, 0], [100, 0, 0], [100, 100, 0], [0, 100, 0], [50, 50, 0]],
  triangles: [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]],
  sides: [[0, 1], [1, 2], [3, 2], [0, 3]],
  toleranceMm: 1e-4,
  maxSpans: 4,
  cornerDegrees: 10,
  maxPatches: 9,
  maxIterations: 1000,
  maxRefinements: 0,
};

test("registers the four sides and recovers a planar square in physical millimetres", (): void => {
  const fitted = fitRecoveryChartSurface(square);
  assert.ok(fitted.success);
  const result = fitted.value;
  assert.ok(result.qualified, result.joint.diagnostics.join("\n"));
  assert.deepEqual(result.map.parameters, [[0, 0], [1, 0], [1, 1], [0, 1], [0.5, 0.5]]);
  assert.deepEqual(result.partition, { u: [0, 1], v: [0, 1] });
  assert.equal(result.boundary.length, 4);
  // Sides of one span change nowhere, so one line per axis cuts the square.
  assert.equal(result.patches.length, 4);
  // A 100 mm square has area 10,000 mm². Admission measures the numerical
  // fit against its declared sampled-position tolerance.
  assert.equal(result.areaObservation.sourceAreaMm2, 10_000);
  assert.ok(result.areaObservation.qualified);
  assert.ok(Math.abs((result.areaObservation.integratedAreaMm2 ?? 0) - 10_000) < 1e-8);
  assert.ok(result.joint.maximumMm <= square.toleranceMm);
});

// One wave of 2 mm on a plate of 2 m, observed on a grid of 24 by 24 squares.
function checkPlate(folded: boolean): void {
  const count: number = 24;
  function plate(scale: number): Input {
    const id = (i: number, j: number): number => j * (count + 1) + i;
    const line: number[] = Array.from({ length: count + 1 }, (_, i) => i);
    return {
      ...square,
      name: "plate",
      verticesMm: line.flatMap((j) => line.map((i): [number, number, number] => {
        const x: number = (2000 * i) / count,
          y: number = (2000 * j) / count;
        if (folded) {
          // Flat sides give the initial four patches. Along the middle row
          // the first half has heights 0, 1, 2, 1, 0 at equal intervals.
          // Their fourth difference is 4 mm, greater than 16 * 0.05 mm
          // allowed about a cubic. A split puts both peaks on patch edges.
          const u: number = i / count;
          const rise: number = 1 - Math.abs(4 * u - (u < 0.5 ? 1 : 3));
          const z: number = (u < 0.5 ? 2 : -2) * rise * (1 - Math.abs(2 * j / count - 1));
          return [scale * x, scale * y, scale * z];
        }
        return [scale * x, scale * y, scale * 2 * Math.sin((Math.PI * x) / 1000) * Math.cos((Math.PI * y) / 1000)];
      })),
      triangles: line.slice(1).flatMap((j) => line.slice(1).flatMap((i): [number, number, number][] => [
        [id(i - 1, j - 1), id(i, j - 1), id(i, j)],
        [id(i - 1, j - 1), id(i, j), id(i - 1, j)],
      ])),
      sides: [line.map((i) => id(i, 0)), line.map((i) => id(count, i)), line.map((i) => id(i, count)), line.map((i) => id(0, i))],
      toleranceMm: scale * 0.05,
      maxSpans: 64,
      cornerDegrees: 30,
      maxPatches: 400,
      maxRefinements: undefined,
    };
  }
  const fitted = requireRecoveryValue(fitRecoveryChartSurface(plate(1)));
  assert.ok(fitted.qualified, fitted.joint.diagnostics.join("\n"));
  assert.ok(fitted.joint.maximumMm <= 0.05);
  assert.deepEqual(fitted.refinement.unresolved, []);
  // A scale by a power of two changes no rounding, so the cells are the same.
  for (const scale of folded ? [1024, 1 / 1024] : []) {
    const scaled = requireRecoveryValue(fitRecoveryChartSurface(plate(scale)));
    assert.ok(scaled.qualified);
    assert.ok(scaled.joint.maximumMm <= scale * 0.05);
    assert.equal(scaled.refinement.rounds, fitted.refinement.rounds);
    assert.deepEqual(scaled.leafLayout.leaves, fitted.leafLayout.leaves);
  }
  const limited = requireRecoveryValue(fitRecoveryChartSurface({ ...plate(1), maxRefinements: 0 }));
  assert.equal(limited.refinement.rounds, 0);
  assert.equal(fitted.refinement.residualsMm[0], limited.joint.maximumMm);
  // The sine wave's curved sides can already subdivide the collar enough.
  if (!folded) {
    assert.ok(limited.joint.maximumMm <= 0.05, String(limited.joint.maximumMm));
    assert.ok(limited.qualified);
    assert.equal(fitted.refinement.rounds, 0);
    assert.deepEqual(limited.refinement.unresolved, []);
    assert.deepEqual(limited.leafLayout.leaves, fitted.leafLayout.leaves);
    assert.deepEqual(limited.controlsMm, fitted.controlsMm);
    return;
  }
  assert.ok(fitted.refinement.rounds > 0);
  assert.ok(fitted.refinement.residualsMm[0]! > 0.05);
  assert.equal(limited.qualified, false);
  assert.ok(limited.refinement.unresolved.length > 0);
  for (const cell of limited.refinement.unresolved) {
    assert.equal(cell.reason, "rounds");
    assert.ok(cell.maximumMm > 0.05);
  }
}

test("preserves the fitted wave without splitting a qualified collar", (): void => {
  checkPlate(false);
});

test("divides the cells above the tolerance until none is left, at any scale", (): void => {
  checkPlate(true);
});

test("fits under an assumed limit, or none, where the given one has no meaning", (): void => {
  const plain = requireRecoveryValue(fitRecoveryChartSurface(square));
  const cases: readonly [Partial<Input>, string][] = [
    [{ maxSpans: 0 }, "$input.maxSpans"],
    [{ cornerDegrees: 180 }, "$input.cornerDegrees"],
    [{ maxPatches: 0 }, "$input.maxPatches"],
    [{ maxIterations: 0 }, "$input.maxIterations"],
    [{ maxObservationRows: 48 }, "$input.maxObservationRows"],
    [{ maxRefinements: -1 }, "$input.maxRefinements"],
  ];
  for (const [changes, path] of cases) {
    const result = fitRecoveryChartSurface({ ...square, ...changes });
    assert.ok(!result.success && result.value !== null, path);
    assert.deepEqual(result.value.patches, plain.patches, path);
    assert.deepEqual(result.errors.map((finding) => finding.path), [path]);
  }
});

test("refuses incomplete and inconsistent boundary registration before fitting", (): void => {
  const cases: readonly [Partial<Input>, RegExp][] = [
    [{ sides: [[0], square.sides[1], square.sides[2], square.sides[3]] }, /Four nonempty/],
    [{ sides: [[0, 5], square.sides[1], square.sides[2], square.sides[3]] }, /Four nonempty/],
    [{ sides: [[0, 0, 1], square.sides[1], square.sides[2], square.sides[3]] }, /boundary observation edge is collapsed/],
    [{ sides: [square.sides[0], square.sides[1], [2, 3], square.sides[3]] }, /disagree at a private chart corner/],
    [{ boundaries: [] }, /supply all four chart boundaries/],
    [{ maxPatches: 3 }, /Boundary collar exceeds maxLeaves/],
  ];
  for (const [changes, error] of cases) {
    const result = fitRecoveryChartSurface({ ...square, ...changes });
    assert.ok(!result.success);
    assert.equal(result.value, null);
    assert.match(result.errors[0]!.reason, error);
  }
});

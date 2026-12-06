import { AutoMovieEngineMath } from "@automovie/engine";

import { createRecoverySceneInput } from "../../../../../tooling/test-runner/src/support/recovery/createRecoverySceneInput";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { solveRecoveryMapJointStep } from "./solveRecoveryMapJointStep";

describe("solveRecoveryMapJointStep", (): void => {
  const budget = createRecoverySceneInput(1, 1).budget;
  const cameraWidth: number = 17;

  /** Eight landmarks of eight rows each, from a fixed linear congruential stream. */
  function blocks(): Parameters<typeof solveRecoveryMapJointStep>[0] {
    let state: number = 31;
    function random(): number {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 0x100000000 - 0.5;
    }
    return Array.from({ length: 8 }, () => ({
      pointRows: Array.from({ length: 8 }, (): number[] => Array.from({ length: 3 }, random)),
      cameraRows: Array.from({ length: 8 }, (): number[] => Array.from({ length: cameraWidth }, random)),
      right: Array.from({ length: 8 }, random),
    }));
  }

  test("eliminates variable-width landmarks without changing the original design", (): void => {
    const design = blocks();
    for (const damping of [0, 0.03]) {
      const actual = solveRecoveryMapJointStep(design, 1e-8, damping, budget);
      // The reference assembles the full original design and solves it by SVD.
      const width: number = cameraWidth + 3 * design.length;
      const rows: number[][] = [];
      const right: number[] = [];
      for (let point: number = 0; point < design.length; point++)
        for (let row: number = 0; row < design[point].right.length; row++) {
          const values: number[] = new Array<number>(width).fill(0);
          for (let column: number = 0; column < cameraWidth; column++) values[column] = design[point].cameraRows[row][column];
          for (let column: number = 0; column < 3; column++)
            values[cameraWidth + 3 * point + column] = design[point].pointRows[row][column];
          rows.push(values);
          right.push(design[point].right[row]);
        }
      const scales: number[] = Array.from({ length: width }, (_: unknown, column: number): number =>
        rows.reduce((norm: number, row: number[]): number => Math.hypot(norm, row[column]), 0),
      );
      const normalized: number[][] = rows.map((row: number[]): number[] => row.map((value: number, at: number): number => value / scales[at]));
      if (damping > 0)
        for (let row: number = 0; row < width; row++) {
          normalized.push(Array.from({ length: width }, (_: unknown, column: number): number => (row === column ? Math.sqrt(damping) : 0)));
          right.push(0);
        }
      const factors = AutoMovieEngineMath.decomposeSingularMatrix(normalized, {
        maxEntries: budget.maxLinearEntries,
        maxSweeps: 128,
        orthogonalityTolerance: 1e-12,
      });
      const expected: number[] = new Array<number>(width).fill(0);
      for (let component: number = 0; component < width; component++) {
        const coefficient: number =
          right.reduce((sum: number, value: number, at: number): number => sum + value * factors.leftColumns[component][at], 0) /
          factors.singularValues[component];
        for (let column: number = 0; column < width; column++)
          expected[column] += (coefficient * factors.rightColumns[component][column]) / scales[column];
      }
      const observed: number[] = [...actual.cameraStep, ...actual.pointSteps.flat()];
      assert.ok(
        expected.every((value: number, at: number): boolean => Math.abs(value - observed[at]) <= 1e-7),
        "general-width block and camera QR equal full original solve",
      );
    }
  });

  test("restores physical increments from a diagonal block in closed form", (): void => {
    // Each coordinate has one row a·x = r, so x = r / a, and unit damping on
    // the unit-scaled columns halves every step.
    const diagonal: Parameters<typeof solveRecoveryMapJointStep>[0] = [
      {
        cameraRows: [[0], [0], [0], [5]],
        pointRows: [[2, 0, 0], [0, 3, 0], [0, 0, 4], [0, 0, 0]],
        right: [4, 9, 16, 25],
      },
    ];
    const near = (actual: readonly number[], expected: readonly number[]): boolean =>
      actual.length === expected.length && actual.every((value: number, at: number): boolean => Math.abs(value - expected[at]) <= 1e-12);
    const undamped = solveRecoveryMapJointStep(diagonal, 1e-8, 0, budget);
    assert.ok(near(undamped.cameraStep, [5]) && near(undamped.pointSteps[0], [2, 3, 4]), "undamped");
    assert.equal(undamped.metric, undefined, "no metric unless retained");
    const damped = solveRecoveryMapJointStep(diagonal, 1e-8, 1, budget, true);
    assert.ok(near(damped.cameraStep, [2.5]) && near(damped.pointSteps[0], [1, 1.5, 2]), "unit damping");
    assert.equal(damped.metric?.width, 4, "retained metric width");
  });

  test("refuses unobservable or over-budget steps before damping", (): void => {
    const design = blocks();
    const missing = design.map((block) => ({
      ...block,
      cameraRows: block.cameraRows.map((row: number[]): number[] => row.map((value: number, column: number): number => (column === 16 ? 0 : value))),
    }));
    assert.throws(() => solveRecoveryMapJointStep(missing, 1e-8, 1, budget), "an unobserved camera column");
    assert.throws(() => solveRecoveryMapJointStep(design, 1e-8, 1, { ...budget, maxLinearEntries: 1000 }), "an exhausted linear budget");
  });
});

import type { IAutoMovieRecoveryMapJointBlock } from "../contracts";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { RecoverySolverRefusal } from "../operation-results/RecoverySolverRefusal";
import { createRecoverySceneInput } from "../test/recovery/createRecoverySceneInput";
import type { IRecoveryMapSparseBlock } from "./IRecoveryMapSparseBlock";
import { factorRecoveryMapJointStep } from "./factorRecoveryMapJointStep";
import { factorRecoveryMapSparseJointStep } from "./factorRecoveryMapSparseJointStep";

describe("factorRecoveryMapSparseJointStep", (): void => {
  const budget = createRecoverySceneInput(1, 1).budget;

  test("reads each point row once for prediction when damping changes", (): void => {
    const counts: number[] = [];
    for (const size of [8, 16]) {
      // Every two views contribute four orthogonal rows for three coordinates
      // and a camera parameter. The undamped solution is [1, 2, 3, 4].
      const rows = new Float64Array(size * 6);
      const camera = new Float64Array(size * 2);
      const right = new Float64Array(size * 2);
      for (let row = 0; row < size * 2; row++) {
        const axis = row % 4;
        if (axis === 3) camera[row] = 1;
        else rows[3 * row + axis] = 1;
        right[row] = axis + 1;
      }
      let reads = 0;
      const model = factorRecoveryMapSparseJointStep([{
        observationCount: size,
        pointRows: new Proxy(rows, {
          get(target, key) {
            if (typeof key === "string" && /^\d+$/u.test(key)) reads++;
            return Reflect.get(target, key);
          },
        }),
        cameraOffsets: new Int32Array(size),
        cameraSizes: new Int32Array(size).fill(1),
        cameraValueStarts: Int32Array.from({ length: size }, (_, i) => 2 * i),
        cameraValues: camera,
        right,
      }], 1, 1e-8, budget);
      const original = model.solve(0);
      reads = 0;
      for (const damping of [1, 3, 1]) {
        const result = model.solve(damping);
        const values = [...result.step.pointSteps[0]!, ...result.step.cameraStep];
        for (const [i, value] of values.entries())
          assert.ok(Math.abs(value - (i + 1) / (1 + damping)) <= 1e-12);
        assert.ok(result.predicted > 0);
      }
      counts.push(reads);
      assert.deepEqual(model.solve(0), original);
    }
    // Three predictions, two pixel components and three coordinates per view.
    assert.deepEqual(counts, [18 * 8, 18 * 16]);
  });

  test("matches dense factorRecoveryMapJointStep across sparse multi-camera blocks", (): void => {
    // 4 cameras: camera 0 fixed (0 unknowns), camera 1 direction (5 unknowns),
    // cameras 2 and 3 free (6 unknowns each) -> total cameraWidth = 17.
    const camOffsets: readonly number[] = [0, 0, 5, 11];
    const camSizes: readonly number[] = [0, 5, 6, 6];
    const cameraWidth: number = 17;

    let seed: number = 97;
    function random(): number {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 0x100000000 - 0.5;
    }

    const sparseBlocks: IRecoveryMapSparseBlock[] = [];
    const denseBlocks: IAutoMovieRecoveryMapJointBlock[] = [];

    // 12 landmarks, each observed by 2 or 3 cameras.
    for (let l: number = 0; l < 12; l++) {
      const views: number[] =
        l % 3 === 0 ? [0, 1, 2] : l % 3 === 1 ? [1, 2, 3] : [0, 2, 3];
      const obsCount: number = views.length;
      const pointRowsFlat: Float64Array = new Float64Array(obsCount * 6);
      const cameraOffsets: Int32Array = new Int32Array(obsCount);
      const cameraSizes: Int32Array = new Int32Array(obsCount);
      const cameraValueStarts: Int32Array = new Int32Array(obsCount);
      const rightFlat: Float64Array = new Float64Array(obsCount * 2);
      const pointRowsDense: number[][] = [];
      const cameraRowsDense: number[][] = [];
      const rightDense: number[] = [];

      let totalCamVals: number = 0;
      for (let o: number = 0; o < obsCount; o++) {
        const v: number = views[o]!;
        cameraOffsets[o] = camOffsets[v]!;
        cameraSizes[o] = camSizes[v]!;
        cameraValueStarts[o] = totalCamVals;
        totalCamVals += camSizes[v]! * 2;
      }
      const cameraValues: Float64Array = new Float64Array(totalCamVals);

      for (let o: number = 0; o < obsCount; o++) {
        const v: number = views[o]!;
        const cOff: number = camOffsets[v]!;
        const cSize: number = camSizes[v]!;
        const valStart: number = cameraValueStarts[o]!;
        for (let axis: number = 0; axis < 2; axis++) {
          const pRow: number[] = [random(), random(), random()];
          const rIdx: number = o * 2 + axis;
          pointRowsFlat[rIdx * 3] = pRow[0]!;
          pointRowsFlat[rIdx * 3 + 1] = pRow[1]!;
          pointRowsFlat[rIdx * 3 + 2] = pRow[2]!;
          pointRowsDense.push(pRow);

          const cRow: number[] = new Array<number>(cameraWidth).fill(0);
          for (let c: number = 0; c < cSize; c++) {
            const val: number = random();
            cRow[cOff + c] = val;
            cameraValues[valStart + axis * cSize + c] = val;
          }
          cameraRowsDense.push(cRow);

          const rhs: number = random();
          rightFlat[rIdx] = rhs;
          rightDense.push(rhs);
        }
      }

      sparseBlocks.push({
        observationCount: obsCount,
        pointRows: pointRowsFlat,
        cameraOffsets,
        cameraSizes,
        cameraValueStarts,
        cameraValues,
        right: rightFlat,
      });
      denseBlocks.push({
        pointRows: pointRowsDense,
        cameraRows: cameraRowsDense,
        right: rightDense,
      });
    }

    const sparseModel = factorRecoveryMapSparseJointStep(
      sparseBlocks,
      cameraWidth,
      1e-8,
      budget,
    );
    const denseModel = factorRecoveryMapJointStep(denseBlocks, 1e-8, budget);

    assert.ok(Math.abs(sparseModel.gradient - denseModel.gradient) <= 1e-12);
    assert.ok(
      Math.abs(sparseModel.minimumPointDesignRatio - denseModel.minimumPointDesignRatio) <=
        1e-12,
    );
    assert.ok(
      Math.abs(sparseModel.cameraDesignRatio - denseModel.cameraDesignRatio) <=
        1e-7,
    );

    for (const damping of [0, 0.05]) {
      const sStep = sparseModel.solve(damping);
      const dStep = denseModel.solve(damping);
      assert.ok(Math.abs(sStep.length - dStep.length) <= 1e-7, `length ${damping}`);
      assert.ok(
        Math.abs(sStep.predicted - dStep.predicted) <= 1e-7,
        `predicted ${damping}`,
      );
      for (let c: number = 0; c < cameraWidth; c++)
        assert.ok(
          Math.abs(sStep.step.cameraStep[c]! - dStep.step.cameraStep[c]!) <=
            1e-7,
          `camera ${c} at damping ${damping}`,
        );
      for (let l: number = 0; l < denseBlocks.length; l++)
        for (let a: number = 0; a < 3; a++)
          assert.ok(
            Math.abs(
              sStep.step.pointSteps[l]![a]! - dStep.step.pointSteps[l]![a]!,
            ) <= 1e-7,
            `point ${l}[${a}] at damping ${damping}`,
          );
    }
  });

  test("handles cameraWidth === 0 (landmark-only) with exact parity", (): void => {
    const pointRows: Float64Array = Float64Array.from([
      1, 0, 0,
      0, 1, 0,
      0, 0, 1,
      1, 1, 1,
    ]);
    const right: Float64Array = Float64Array.from([2, -1, 0.5, 1.5]);
    const sparseBlock: IRecoveryMapSparseBlock = {
      observationCount: 2,
      pointRows,
      cameraOffsets: Int32Array.of(0, 0),
      cameraSizes: Int32Array.of(0, 0),
      cameraValueStarts: Int32Array.of(0, 0),
      cameraValues: new Float64Array(0),
      right,
    };
    const denseBlock: IAutoMovieRecoveryMapJointBlock = {
      pointRows: [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
        [1, 1, 1],
      ],
      cameraRows: [[], [], [], []],
      right: [2, -1, 0.5, 1.5],
    };
    const sparse = factorRecoveryMapSparseJointStep([sparseBlock], 0, 1e-8, budget);
    const dense = factorRecoveryMapJointStep([denseBlock], 1e-8, budget);
    assert.equal(sparse.cameraDesignRatio, 1);
    for (const damping of [0, 0.1]) {
      const s = sparse.solve(damping);
      const d = dense.solve(damping);
      assert.deepEqual(s.step.cameraStep, []);
      for (let a: number = 0; a < 3; a++)
        assert.ok(
          Math.abs(s.step.pointSteps[0]![a]! - d.step.pointSteps[0]![a]!) <= 1e-12,
        );
    }
  });

  test("matches dense solver when camera offsets are non-monotonic (ga > gb) inside a landmark block", (): void => {
    // Camera 2 (offset 6, size 3) appears BEFORE camera 1 (offset 0, size 6) in the same block.
    const cameraWidth: number = 9;
    let seed: number = 42;
    function random(): number {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 0x100000000 - 0.5;
    }
    const sparseBlocks: IRecoveryMapSparseBlock[] = [];
    const denseBlocks: IAutoMovieRecoveryMapJointBlock[] = [];
    for (let l: number = 0; l < 6; l++) {
      // Deliberately descending camera offsets: (6, size 3) then (0, size 6).
      const specs: readonly (readonly [number, number])[] = [
        [6, 3],
        [0, 6],
        [6, 3],
      ];
      const obsCount: number = specs.length;
      const pointRowsFlat: Float64Array = new Float64Array(obsCount * 6);
      const cameraOffsets: Int32Array = new Int32Array(obsCount);
      const cameraSizes: Int32Array = new Int32Array(obsCount);
      const cameraValueStarts: Int32Array = new Int32Array(obsCount);
      const rightFlat: Float64Array = new Float64Array(obsCount * 2);
      let totalVals: number = 0;
      for (let o: number = 0; o < obsCount; o++) {
        cameraOffsets[o] = specs[o]![0];
        cameraSizes[o] = specs[o]![1];
        cameraValueStarts[o] = totalVals;
        totalVals += specs[o]![1] * 2;
      }
      const cameraValues: Float64Array = new Float64Array(totalVals);
      const pDense: number[][] = [];
      const cDense: number[][] = [];
      const rDense: number[] = [];
      for (let o: number = 0; o < obsCount; o++) {
        const cOff: number = specs[o]![0];
        const cSize: number = specs[o]![1];
        const vStart: number = cameraValueStarts[o]!;
        for (let axis: number = 0; axis < 2; axis++) {
          const rIdx: number = o * 2 + axis;
          const pRow: number[] = [random(), random(), random()];
          pointRowsFlat[rIdx * 3] = pRow[0]!;
          pointRowsFlat[rIdx * 3 + 1] = pRow[1]!;
          pointRowsFlat[rIdx * 3 + 2] = pRow[2]!;
          pDense.push(pRow);
          const cRow: number[] = new Array<number>(cameraWidth).fill(0);
          for (let c: number = 0; c < cSize; c++) {
            const val: number = random();
            cRow[cOff + c] = val;
            cameraValues[vStart + axis * cSize + c] = val;
          }
          cDense.push(cRow);
          const rhs: number = random();
          rightFlat[rIdx] = rhs;
          rDense.push(rhs);
        }
      }
      sparseBlocks.push({
        observationCount: obsCount,
        pointRows: pointRowsFlat,
        cameraOffsets,
        cameraSizes,
        cameraValueStarts,
        cameraValues,
        right: rightFlat,
      });
      denseBlocks.push({ pointRows: pDense, cameraRows: cDense, right: rDense });
    }
    const sparse = factorRecoveryMapSparseJointStep(sparseBlocks, cameraWidth, 1e-8, budget);
    const dense = factorRecoveryMapJointStep(denseBlocks, 1e-8, budget);
    for (const damping of [0, 0.02]) {
      const s = sparse.solve(damping);
      const d = dense.solve(damping);
      for (let c: number = 0; c < cameraWidth; c++)
        assert.ok(Math.abs(s.step.cameraStep[c]! - d.step.cameraStep[c]!) <= 1e-7);
    }
  });

  test("falls back to orthogonal QR+SVD on ill-conditioned camera design (undamped & damped) and refuses rank-degenerate design", (): void => {
    function buildConditioned(eps: number): {
      sparse: IRecoveryMapSparseBlock[];
      dense: IAutoMovieRecoveryMapJointBlock[];
    } {
      // 2 camera columns where col 1 = col 0 + eps * orthogonal perturbation -> design ratio ~ eps.
      const sparse: IRecoveryMapSparseBlock[] = [];
      const dense: IAutoMovieRecoveryMapJointBlock[] = [];
      const seeds: readonly (readonly [number, number, number])[] = [
        [1, 0.3, -0.4],
        [-0.5, 1.2, 0.2],
        [0.4, -0.7, 1.1],
      ];
      for (let l: number = 0; l < 3; l++) {
        const obsCount: number = 3;
        const pointRowsFlat: Float64Array = new Float64Array(obsCount * 6);
        const cameraOffsets: Int32Array = Int32Array.of(0, 0, 0);
        const cameraSizes: Int32Array = Int32Array.of(2, 2, 2);
        const cameraValueStarts: Int32Array = Int32Array.of(0, 4, 8);
        const cameraValues: Float64Array = new Float64Array(obsCount * 4);
        const rightFlat: Float64Array = new Float64Array(obsCount * 2);
        const pDense: number[][] = [];
        const cDense: number[][] = [];
        const rDense: number[] = [];
        for (let r: number = 0; r < obsCount * 2; r++) {
          const pRow: number[] = [
            r % 3 === 0 ? 1 : 0.1 * (l + 1),
            r % 3 === 1 ? 1 : -0.15 * (r + 1),
            r % 3 === 2 ? 1 : 0.2 * (l + r),
          ];
          pointRowsFlat[r * 3] = pRow[0]!;
          pointRowsFlat[r * 3 + 1] = pRow[1]!;
          pointRowsFlat[r * 3 + 2] = pRow[2]!;
          pDense.push(pRow);

          const base: number = seeds[l]![r % 3]! * (r < 3 ? 1 : -0.7);
          const ortho: number = (r % 2 === 0 ? 1 : -1) * (l + 1) * 0.5;
          const c0: number = base;
          const c1: number = base + eps * ortho;
          const o: number = Math.floor(r / 2);
          const axis: number = r % 2;
          cameraValues[o * 4 + axis * 2] = c0;
          cameraValues[o * 4 + axis * 2 + 1] = c1;
          cDense.push([c0, c1]);

          const rhs: number = 0.25 * (r + 1) - 0.1 * l;
          rightFlat[r] = rhs;
          rDense.push(rhs);
        }
        sparse.push({
          observationCount: obsCount,
          pointRows: pointRowsFlat,
          cameraOffsets,
          cameraSizes,
          cameraValueStarts,
          cameraValues,
          right: rightFlat,
        });
        dense.push({ pointRows: pDense, cameraRows: cDense, right: rDense });
      }
      return { sparse, dense };
    }

    // Condition ~ 1e-5 triggers orthogonal QR+SVD fallback on both undamped & small damped paths.
    const ill = buildConditioned(2e-5);
    const sparseIll = factorRecoveryMapSparseJointStep(ill.sparse, 2, 1e-8, budget);
    const denseIll = factorRecoveryMapJointStep(ill.dense, 1e-8, budget);
    assert.ok(sparseIll.cameraDesignRatio < 1e-4);
    assert.ok(
      Math.abs(sparseIll.cameraDesignRatio - denseIll.cameraDesignRatio) <= 1e-9,
    );
    for (const damping of [0, 1e-12]) {
      const s = sparseIll.solve(damping);
      const d = denseIll.solve(damping);
      for (let c: number = 0; c < 2; c++)
        assert.ok(
          Math.abs(s.step.cameraStep[c]! - d.step.cameraStep[c]!) <= 1e-6,
          `ill-conditioned camera ${c} at damping ${damping}`,
        );
    }

    // Rank-degenerate camera design (eps = 1e-11 < minimumRatio = 1e-8) throws RecoverySolverRefusal.
    const degenerate = buildConditioned(1e-11);
    assert.throws(
      () => factorRecoveryMapSparseJointStep(degenerate.sparse, 2, 1e-8, budget),
      RecoverySolverRefusal,
    );
  });
});

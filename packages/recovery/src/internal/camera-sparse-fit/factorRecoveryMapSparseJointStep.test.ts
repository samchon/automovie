import type { IAutoMovieRecoveryMapJointBlock } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createRecoverySceneInput } from "../test/recovery/createRecoverySceneInput";
import type { IRecoveryMapSparseBlock } from "./IRecoveryMapSparseBlock";
import { factorRecoveryMapJointStep } from "./factorRecoveryMapJointStep";
import { factorRecoveryMapSparseJointStep } from "./factorRecoveryMapSparseJointStep";

describe("factorRecoveryMapSparseJointStep", (): void => {
  const budget = createRecoverySceneInput(1, 1).budget;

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
});

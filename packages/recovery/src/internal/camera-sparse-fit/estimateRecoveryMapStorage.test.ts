import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieRecoveryMapDesignFactor, IAutoMovieRecoveryMapElimination, IAutoMovieRecoveryMapJointBlock } from "@automovie/interface";

import { countRecoveryMapCameraUnknowns } from "../camera-calibration/countRecoveryMapCameraUnknowns";
import { estimateRecoveryMapStorage } from "./estimateRecoveryMapStorage";
import { factorRecoveryMapDesign } from "./factorRecoveryMapDesign";
import type { IRecoveryMapStorage } from "./IRecoveryMapStorage";
import { prepareRecoveryMapJointBlocks } from "./prepareRecoveryMapJointBlocks";

describe("estimateRecoveryMapStorage", (): void => {
  // The numbers in the arrays that the solver really returns are counted.
  test("states the bytes that the solver allocates", (): void => {
    for (const [cameras, landmarks, views] of [[2, 9, 2], [3, 40, 3], [4, 12, 4]] as const) {
      const width: number = countRecoveryMapCameraUnknowns(cameras);
      const blocks: IAutoMovieRecoveryMapJointBlock[] = Array.from({ length: landmarks }, (_: unknown, point: number) => {
        const rows: number[] = Array.from({ length: 2 * views }, (__: unknown, row: number): number => row);
        return {
          pointRows: rows.map((row: number): number[] => [0, 1, 2].map((axis: number): number => wave(point, row, axis + 100))),
          cameraRows: rows.map((row: number): number[] => Array.from({ length: width }, (__: unknown, column: number): number => wave(point, row, column))),
          right: rows.map((row: number): number => wave(point, row, 200)),
        };
      });
      const prepared: ReturnType<typeof prepareRecoveryMapJointBlocks> = prepareRecoveryMapJointBlocks(blocks, 1e-12, { maxSingularSweeps: 64 }, false);
      const eliminated: IAutoMovieRecoveryMapElimination = prepared.eliminate(1);
      const undamped: IAutoMovieRecoveryMapElimination = prepared.eliminate(0);
      const factor: IAutoMovieRecoveryMapDesignFactor = factorRecoveryMapDesign(undamped.rows, undamped.right, 1e-12, { maxSingularSweeps: 64 });
      const expected: IRecoveryMapStorage = {
        design: 8 * count(blocks),
        elimination: 8 * count(eliminated),
        factor: 8 * count([factor.rows, factor.rank.leftColumns, factor.rank.rightColumns]),
        total: 0,
      };
      assert.deepEqual(
        { ...estimateRecoveryMapStorage({ cameras, landmarks, observations: landmarks * views }), total: 0 },
        expected,
        `${cameras} cameras`,
      );
    }
  });
});

/** Rows without a dependence between them. */
function wave(point: number, row: number, column: number): number {
  return Math.sin(1 + 12.9898 * point + 78.233 * row + 37.719 * column * (1 + 0.1 * row) + 3.7 * point * column);
}

/** The numbers in a value. */
function count(value: unknown): number {
  if (typeof value === "number") return 1;
  return typeof value === "object" && value !== null
    ? Object.values(value).reduce((sum: number, entry: unknown): number => sum + count(entry), 0)
    : 0;
}

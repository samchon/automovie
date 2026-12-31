import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieRecoveryMapElimination,
  IAutoMovieRecoveryMapJointBlock,
  IAutoMovieRecoveryMapJointPreparation,
} from "../contracts";

import { prepareRecoveryMapJointBlocks } from "./prepareRecoveryMapJointBlocks";

describe("prepareRecoveryMapJointBlocks", (): void => {
  const budget: { readonly maxSingularSweeps: number } = { maxSingularSweeps: 96 };
  // Each landmark coordinate and the camera column have one observing row.
  const block: IAutoMovieRecoveryMapJointBlock = {
    cameraRows: [[0], [0], [0], [5]],
    pointRows: [
      [2, 0, 0],
      [0, 3, 0],
      [0, 0, 4],
      [0, 0, 0],
    ],
    right: [4, 9, 16, 25],
  };

  test("measures the original column scales, the point ratio and the scaled gradient", (): void => {
    const prepared: IAutoMovieRecoveryMapJointPreparation = prepareRecoveryMapJointBlocks([block], 1e-8, budget, true);
    assert.deepEqual(
      [prepared.cameraWidth, prepared.cameraScales, prepared.pointScales, prepared.minimumPointDesignRatio],
      [1, [5], [[2, 3, 4]], 1],
    );
    // The unit-scaled columns meet the right side at 4, 9, 16 and 25.
    assert.equal(prepared.gradient, 25);
    assert.equal(prepareRecoveryMapJointBlocks([block], 1e-8, budget, false).gradient, null, "no gradient unless asked");
  });

  test("eliminates each landmark into its triangle and the reduced camera rows", (): void => {
    const undamped: IAutoMovieRecoveryMapElimination = prepareRecoveryMapJointBlocks([block], 1e-8, budget, false).eliminate(0);
    assert.deepEqual(undamped.triangular, [[[1, 0, 0, 0, 4], [0, 1, 0, 0, 9], [0, 0, 1, 0, 16]]]);
    assert.deepEqual([undamped.rows, undamped.right], [[[1]], [25]]);
    // Unit damping rotates each scaled right value r into -r / √2 on a camera-free
    // row and appends one camera damping row.
    const damped: IAutoMovieRecoveryMapElimination = prepareRecoveryMapJointBlocks([block], 1e-8, budget, false).eliminate(1);
    assert.deepEqual(damped.rows, [[1], [0], [0], [0], [1]]);
    const expected: number[] = [25, -4 / Math.SQRT2, -9 / Math.SQRT2, -16 / Math.SQRT2, 0];
    damped.right.forEach((value: number, at: number): void =>
      assert.ok(Math.abs(value - expected[at]) <= 32 * Number.EPSILON, `right ${at}`),
    );
    assert.throws(
      () => prepareRecoveryMapJointBlocks([block], 1e-8, budget, false).eliminate(-1),
      /admitted elimination damping/u,
    );
  });

  test("reads the camera support once, so a damping reads each camera entry only to scale it", (): void => {
    let reads: number = 0;
    const counted = (rows: number[][]): number[][] =>
      rows.map((row) => new Proxy(row, {
        get(target, key, receiver): unknown {
          if (typeof key === "string" && /^[0-9]+$/u.test(key)) ++reads;
          return Reflect.get(target, key, receiver);
        },
      }));
    // Each landmark leaves one of the two camera columns unobserved, so finding
    // the support again would read every row of that column again.
    const first: IAutoMovieRecoveryMapJointBlock = { ...block, cameraRows: counted([[0, 0], [0, 0], [0, 0], [5, 0]]) };
    const second: IAutoMovieRecoveryMapJointBlock = { ...block, cameraRows: counted([[0, 0], [0, 0], [0, 0], [0, 5]]) };
    const prepared = prepareRecoveryMapJointBlocks([first, second], 1e-8, budget, false);
    for (const damping of [0, 1, 2]) {
      reads = 0;
      prepared.eliminate(damping);
      assert.equal(reads, 2 * 4 * 2, `damping ${damping}`);
    }
  });

  test("refuses a map without landmarks", (): void => {
    assert.throws(() => prepareRecoveryMapJointBlocks([], 1e-8, budget, false), /joint blocks required/u, "no landmark");
  });

  test("refuses incomplete, unobserved and degenerate landmark blocks", (): void => {
    const cases: readonly [string, IAutoMovieRecoveryMapJointBlock, RegExp][] = [
      [
        "one observation",
        { cameraRows: [[0], [5]], pointRows: [[2, 0, 0], [0, 3, 4]], right: [1, 2] },
        /at least two complete observations/u,
      ],
      ["a short point row", { ...block, pointRows: [[2, 0], [0, 3, 0], [0, 0, 4], [0, 0, 0]] }, /Jacobian blocks/u],
      ["an unobserved coordinate", { ...block, pointRows: [[2, 0, 0], [0, 3, 0], [0, 0, 0], [0, 0, 0]] }, /unresolved landmark direction/u],
      ["no camera evidence", { ...block, cameraRows: [[0], [0], [0], [0]] }, /unresolved joint camera direction/u],
      [
        "two equal point columns",
        { ...block, pointRows: [[1, 1, 0], [1, 1, 0], [0, 0, 1], [0, 0, 1]] },
        /rank-degenerate landmark block/u,
      ],
    ];
    for (const [label, input, message] of cases)
      assert.throws(() => prepareRecoveryMapJointBlocks([input], 1e-8, budget, false), message, label);
  });
});

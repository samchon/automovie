import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { validateRecoveryPhotoSharing } from "./validateRecoveryPhotoSharing";

describe("validateRecoveryPhotoSharing", (): void => {
  test("numbers the blocks of fixed and moving cameras", (): void => {
    const result: ReturnType<typeof validateRecoveryPhotoSharing> = validateRecoveryPhotoSharing({
      persons: 2,
      frames: 10,
      views: 3,
      blocks: { shape: [2, 1, 1], pose: [2, 10, 1], fixed: [1, 1, 3], moving: [1, 10, 3] },
    });
    assert.ok(result.success);
    assert.deepEqual(result.value.counts, { shape: 2, pose: 20, fixed: 3, moving: 30 });
    assert.equal(result.value.blockOf("shape", 1, 7, 2), 1);
    assert.equal(result.value.blockOf("pose", 1, 7, 2), 17);
    assert.equal(result.value.blockOf("fixed", 1, 7, 2), 2);
    assert.equal(result.value.blockOf("moving", 1, 7, 2), 23);
    // Every block of the moving cameras is used, and none twice.
    const used: Set<number> = new Set<number>();
    for (let frame: number = 0; frame < 10; frame++)
      for (let view: number = 0; view < 3; view++) used.add(result.value.blockOf("moving", 0, frame, view));
    assert.deepEqual([...used], Array.from({ length: 30 }, (_: unknown, at: number): number => at));
    assert.throws((): number => result.value.blockOf("lens", 0, 0, 0), RangeError);
  });

  test("admits twins with one shape, a growing child and one lens for all views", (): void => {
    const result: ReturnType<typeof validateRecoveryPhotoSharing> = validateRecoveryPhotoSharing({
      persons: 2,
      frames: 4,
      views: 3,
      blocks: { twins: [1, 1, 1], growing: [2, 4, 1], lens: [1, 1, 1] },
    });
    assert.ok(result.success);
    assert.equal(result.value.blockOf("twins", 0, 3, 1), result.value.blockOf("twins", 1, 0, 2));
    assert.notEqual(result.value.blockOf("growing", 0, 0, 0), result.value.blockOf("growing", 0, 1, 0));
  });

  test("refuses counts that are not whole and axes that share only in part", (): void => {
    const partial: ReturnType<typeof validateRecoveryPhotoSharing> = validateRecoveryPhotoSharing({
      persons: 2, frames: 4, views: 3, blocks: { shape: [2, 1, 1], pose: [2, 3, 1], camera: [3, 1, 2] },
    });
    assert.ok(!partial.success);
    assert.deepEqual(
      partial.errors.map(({ path }): string => path),
      ["$input.blocks.pose[1]", "$input.blocks.camera[0]", "$input.blocks.camera[2]"],
    );
    const counts: ReturnType<typeof validateRecoveryPhotoSharing> = validateRecoveryPhotoSharing({
      persons: 0, frames: 1.5, views: 1, blocks: {},
    });
    assert.ok(!counts.success);
    assert.deepEqual(counts.errors.map(({ path }): string => path), ["$input.persons", "$input.frames"]);
  });
});

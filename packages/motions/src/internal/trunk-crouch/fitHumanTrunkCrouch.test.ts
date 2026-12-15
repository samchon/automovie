import type { IAutoMovieMotionError, IAutoMovieResult } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanTrunk } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";

test("admits an endpoint without preparing any later posture", (): void => {
  for (const minimum of [0, 0.25]) {
    let admitted: boolean = false;
    const result = AutoMovieMotionHumanTrunk.fitCrouch(0.25, (
      depth: number = 0,
    ): IAutoMovieResult<number, IAutoMovieMotionError, null> => {
      assert.ok(!admitted && depth >= 0 && depth <= 0.25);
      if (depth < minimum)
        return refuseHumanMotion({
          kind: "reach", axis: "grip", value: minimum - depth,
          reason: "the grip lies below the wrist",
          fix: "lower the shoulders",
        });
      admitted = true;
      return { success: true, value: depth };
    });
    assert.ok(result.success);
    assert.equal(result.value, minimum);
  }
});

test("fits a common depth for an angular and a linear contact", (): void => {
  const trials: Set<number | undefined> = new Set();
  const result = AutoMovieMotionHumanTrunk.fitCrouch(0.3, (
    depth?: number,
  ): IAutoMovieResult<number, IAutoMovieMotionError, null> => {
    assert.ok(!trials.has(depth));
    trials.add(depth);
    const drop: number = depth ?? 0;
    const errors: IAutoMovieMotionError[] = [];
    // A tilt of at most five degrees requires at least 15 cm of drop.
    // The other hand reaches no farther than 16 cm below its entry.
    for (const [value, maximum, unit] of [
      [20 - 100 * drop, 5, "deg"],
      [drop, 0.16, "m"],
    ] as const)
      if (value > maximum)
        errors.push(...refuseHumanMotion({
          kind: "reach", axis: "contact", value,
          feasible: { kind: "range", minimum: 0, maximum, unit },
          reason: "the hand misses its point or turn",
          fix: "move the shoulder",
        }).errors);
    return errors.length === 0
      ? { success: true, value: drop }
      : { success: false, value: null, errors };
  });
  assert.ok(result.success);
  assert.ok(result.value >= 0.15 && result.value <= 0.16);
});

test("keeps the original refusal and never retries a missing grip", (): void => {
  for (const kind of ["reach", "affordance"] as const) {
    const first = refuseHumanMotion({
      kind, axis: "grip", value: "left",
      reason: "no reachable grip", fix: "place a handle",
    });
    const trials: (number | undefined)[] = [];
    const result = AutoMovieMotionHumanTrunk.fitCrouch(0.2, (depth?: number) => {
      trials.push(depth);
      return depth === undefined ? first : { ...first, warnings: first.errors };
    });
    assert.equal(result, first);
    if (kind === "affordance") assert.deepEqual(trials, [undefined]);
    else assert.equal(trials.at(-1), 0.2);
  }
});

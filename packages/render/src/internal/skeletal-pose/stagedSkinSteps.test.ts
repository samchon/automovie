import type { IAutoMovieMotionInterval, IAutoMovieRig, IAutoMovieRigidTransform, IAutoMovieStagedMotion } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { stageOne } from "../test/render/stageOne";
import type { IStagedFold } from "./IStagedFold";
import { stagedSkinSteps } from "./stagedSkinSteps";

/** Degrees in a radian. */
const RADIAN: number = 180 / Math.PI;

type Joint = NonNullable<IAutoMovieRig["joints"]>[number];

function at(x: number): IAutoMovieRigidTransform {
  return { position: { x, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
}

/** An arm that turns about the up axis at the origin of the body. */
const ARM: Joint = { id: "arm", parent: "body", child: "arm", frame: at(0),
  motion: { type: "axes", axes: [{ id: "swing", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: null, rest: 0 }] } };

function steps(motion: IAutoMovieStagedMotion, folds: readonly IStagedFold[], options: {
  readonly interval?: IAutoMovieMotionInterval;
  readonly reaches?: ReadonlyMap<number, number>;
  readonly tolerance?: (lever: number) => number;
  readonly longest?: number;
} = {}): ReturnType<typeof stagedSkinSteps> {
  return stagedSkinSteps({ motion, body: 0, interval: motion.interval, folds, reaches: new Map(), tolerance: (): number => 0.005, longest: 1, ...options });
}

describe("stagedSkinSteps", (): void => {
  test("follows the pull of a quick turn, at every size", (): void => {
    // 20 rad/s at 0.35 m pull with 140 m/s², so a line of 16.9 ms misses 5 mm: 59.2 steps in a second.
    const swing: IAutoMovieStagedMotion = stageOne({ links: ["body", "arm"], joints: [ARM] }, [{ times: [0, 1], coefficients: [0, 20 * RADIAN, 0, 0] }]);
    for (const size of [1, 10]) assert.deepEqual(
      steps(swing, [{ from: 0, to: 1, radius: 0.35 * size }], { tolerance: (lever): number => lever / 70 }), [{ start: 0, end: 1, count: 60 }]);
    // Nothing of a skin on one side alone moves in itself.
    assert.deepEqual(steps(swing, []), [{ start: 0, end: 1, count: 1 }]);
    assert.deepEqual(steps(swing, [], { longest: 0.02 }), [{ start: 0, end: 1, count: 50 }]);
  });

  test("adds the change of speed to the pull", (): void => {
    // A smooth turn of 1 rad in 1 s: at most 1.5 rad/s and 6 rad/s². 0.35 (6 + 2.25) = 2.8875 m/s², so 8.5 steps.
    const swing: IAutoMovieStagedMotion = stageOne({ links: ["body", "arm"], joints: [ARM] }, [{ times: [0, 1], coefficients: [0, 0, 3 * RADIAN, -2 * RADIAN] }]);
    assert.deepEqual(steps(swing, [{ from: 0, to: 1, radius: 0.35 }]), [{ start: 0, end: 1, count: 9 }]);
  });

  test("adds the turning of a slide, whose reach grows", (): void => {
    const cart: Joint = { id: "cart", parent: "arm", child: "cart", frame: at(1),
      motion: { type: "axes", axes: [{ id: "travel", motion: "slide", direction: { x: 1, y: 0, z: 0 }, range: null, rest: 0 }] } };
    const crane: IAutoMovieStagedMotion = stageOne({ links: ["body", "arm", "cart"], joints: [ARM, cart] },
      [{ times: [0, 1], coefficients: [0, 2 * RADIAN, 0, 0] }, { times: [0, 1], coefficients: [0, 1, 0, 0] }]);
    // The load of 0.1 m goes out to 2.1 m. 4 x 2.1 + 2 x 2 x 1 = 12.4 m/s², so 17.6 steps.
    assert.deepEqual(steps(crane, [{ from: 0, to: 2, radius: 0.1 }]), [{ start: 0, end: 1, count: 18 }]);
    // Seen from the arm the load only slides, and evenly.
    assert.deepEqual(steps(crane, [{ from: 1, to: 2, radius: 0.1 }]), [{ start: 0, end: 1, count: 1 }]);
  });

  test("follows a shape that a channel moves", (): void => {
    // A lid of 12 mm closes in 0.1 s: 0.012 x 600 = 7.2 m/s². A fiftieth of its way is 0.24 mm, so 6.1 steps.
    const lid: IAutoMovieStagedMotion = stageOne({ links: ["body"], channels: [{ id: "lid", unit: "share", range: null, rest: 0 }] },
      [{ times: [0, 0.1], coefficients: [0, 0, 300, -2000] }]);
    const lines: ReturnType<typeof stagedSkinSteps> = steps(lid, [], { reaches: new Map([[0, 0.012]]), tolerance: (lever): number => lever / 50 });
    assert.deepEqual(lines, [{ start: 0, end: 0.1, count: 7 }]);
  });

  test("cuts at a jump, not at a smooth knot, and leaves out what does not exist", (): void => {
    const joints: readonly Joint[] = [ARM];
    const fold: readonly IStagedFold[] = [{ from: 0, to: 1, radius: 0.35 }];
    const jump: IAutoMovieStagedMotion = stageOne({ links: ["body", "arm"], joints }, [{ times: [0, 1, 3, 4], coefficients: [0, 0, 0, 0, 30, 0, 0, 0, 30, 0, 0, 0] }]);
    assert.deepEqual(steps(jump, fold, { longest: 9 }), [{ start: 0, end: 1, count: 1 }, { start: 1, end: 4, count: 1 }]);
    assert.deepEqual(steps(jump, fold, { longest: 9, interval: { start: 2, end: 2 } }), [{ start: 2, end: 2, count: 1 }]);
    const late: IAutoMovieStagedMotion = stageOne({ links: ["body", "arm"], joints }, [{ times: [0, 4], coefficients: [30, 0, 0, 0] }], { start: 1, end: 3 });
    assert.deepEqual(steps(late, fold, { longest: 9 }), [{ start: 1, end: 3, count: 1 }]);
  });
});

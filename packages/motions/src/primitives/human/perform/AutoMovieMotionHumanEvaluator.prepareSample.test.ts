import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionPerformance,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanBase as Base } from "../authoring/locomotion/AutoMovieMotionHumanBase";
import {
  humanPerformer,
  motionSession,
  readPerformance,
} from "../../../internal/test/motions/humanPerformance";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/primitives/human/perform/AutoMovieMotionHumanEvaluator.prepareSample.test.ts",
  line: 16,
  column: 3,
};

describe("compiler performance sampling", (): void => {
  test("reads a deterministic posed sample, root, clinical pose and bones at an action second", (): void => {
    const compiler = motionSession();
    const performance: IAutoMovieMotionPerformance = {
      type: "performance",
      id: "sample-dip",
      location,
      performers: [
        humanPerformer(location, "a", [{
          name: "dip",
          law: {
            type: "human",
            timing: { type: "input" },
            base: { type: "input", operation: "footwork", name: "dip" },
            parts: [],
            policy: {},
          },
          binding: {
            timing: {
              phases: [
                { name: "down", length: 0.4, fixed: true, event: false },
                { name: "deepest", length: 0.4, fixed: true },
              ],
            },
            operands: {
              dip: Base.dip<"down" | "deepest" | "start" | "end">({
                times: { start: "start", deepest: "deepest", end: "end" },
                depth: 0.1,
              }),
            },
          },
        }]),
      ],
    };
    const prepared = compiler.motion.author.prepare(performance, { keypoints: ["a"] });
    if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
    const first = readPerformance(prepared.value, 0.2).performers[0]!;
    const second = readPerformance(prepared.value, 0.2).performers[0]!;
    assert.ok(Number.isFinite(first.root.position.x));
    assert.ok(first.bones !== null && first.bones.length > 0);
    assert.ok(first.motion !== null);
    assert.deepEqual(second.root, first.root);
    assert.deepEqual(second.motion, first.motion);
  });
});

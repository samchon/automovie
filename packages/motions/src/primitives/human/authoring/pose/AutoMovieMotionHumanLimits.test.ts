import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionHumanLimits,
  IAutoMovieMotionPerformance,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanLimits as Limits } from "../../../../index";
import { humanPerformer, motionSession } from "../../../../internal/test/motions/humanPerformance";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanLimits.test.ts",
  line: 12,
  column: 3,
};

type Instant = "cast" | "free" | "start" | "end";

describe("AutoMovieMotionHumanLimits", () => {
  test("narrow declares narrowed clinical joint ranges over an interval and admits in a human program", () => {
    const cast: IAutoMovieMotionHumanLimits.IJoint = {
      flexion: { minimum: 0, maximum: 30 },
      abduction: { minimum: 0, maximum: 0 },
      twist: { minimum: -45, maximum: 45 },
    };
    const declared = Limits.narrow<Instant>({
      start: "cast",
      end: "free",
      joints: { leftLowerArm: cast },
    });
    assert.deepEqual(declared, {
      type: "jointLimits",
      props: { start: "cast", end: "free", joints: { leftLowerArm: cast } },
    });

    const performance: IAutoMovieMotionPerformance = {
      type: "performance",
      id: "limits-narrow",
      location,
      performers: [
        humanPerformer(location, "a", [{
          name: "cast",
          law: {
            type: "human",
            timing: { type: "input" },
            base: { type: "entered", props: {} },
            parts: [{ type: "input", operation: "jointLimits", name: "limits" }],
            policy: {},
          },
          binding: {
            timing: {
              phases: [
                { name: "cast", length: 0.6, fixed: true, event: false },
                { name: "free", length: 0.4, fixed: true },
              ],
            },
            operands: { limits: declared },
          },
        }]),
      ],
    };
    const [action] = performance.performers[0]!.actions;
    assert.ok(action?.program.type === "program");
    const compiled = motionSession().motion.author.program(action.program);
    if (!compiled.success) assert.fail(JSON.stringify(compiled.errors));

    const prepared = motionSession().motion.author.prepare(performance);
    assert.equal(prepared.success, false);
    assert.ok(prepared.errors.some((error) => error.kind === "service"));
  });
});

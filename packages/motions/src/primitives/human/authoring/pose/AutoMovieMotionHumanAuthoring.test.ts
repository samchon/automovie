import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionHumanPartInput,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import {
  AutoMovieMotionHumanAuthoring as Authoring,
  AutoMovieMotionHumanReach as Reach,
  AutoMovieMotionHumanTrunk as Trunk,
} from "../../../../index";
import { humanPerformer, motionSession } from "../../../../internal/test/motions/humanPerformance";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring.test.ts",
  line: 14,
  column: 3,
};

describe("AutoMovieMotionHumanAuthoring", () => {
  test("over attaches earlier part names without mutating the input part and admits in a human program", () => {
    const reach: IAutoMovieMotionHumanPartInput = { type: "input", operation: "reachArm", name: "reach" };
    const layered = Authoring.over(reach, ["crouch"]);
    assert.deepEqual(layered, { type: "input", operation: "reachArm", name: "reach", over: ["crouch"] });
    assert.equal(reach.over, undefined);

    const [action] = humanPerformer(location, "a", [{
      name: "crouchReach",
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "entered", props: {} },
        parts: [
          { type: "input", operation: "trunkCrouch", name: "crouch" },
          layered,
        ],
        policy: {},
      },
      binding: {
        timing: {
          phases: [
            { name: "lower", length: 0.8, fixed: true, event: false },
            { name: "held", length: 0.8, fixed: true },
            { name: "rise", length: 0.8, fixed: true },
          ],
        },
        operands: {
          crouch: Trunk.crouch<"lower" | "held" | "rise" | "end">({
            start: "lower",
            end: "end",
            rise: { start: "lower", end: "held" },
            fall: { start: "rise", end: "end" },
            depth: { type: "knee", degrees: 60 },
            pitch: 15,
          }),
          reach: Reach.arm<"start" | "held" | "rise" | "end">({
            side: "right",
            stages: [{
              type: "goal",
              start: "held",
              end: "rise",
              goal: {
                effector: { type: "hand", side: "right", surface: "palm" },
                target: {
                  type: "world",
                  transform: { position: { x: -0.2, y: 1.0, z: 0.45 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
                },
                align: "frame",
              },
            }],
            start: "start",
            back: "end",
          }),
        },
      },
    }]).actions;
    assert.ok(action?.program.type === "program");
    const compiled = motionSession().motion.author.program(action.program);
    if (!compiled.success) assert.fail(JSON.stringify(compiled.errors));
  });
});

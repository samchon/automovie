import { AutoMovieHumanoidBoneParents } from "@automovie/human";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionPerformance,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanDuck as Duck } from "../../../../index";
import { humanPerformer, motionSession } from "../../../../internal/test/motions/humanPerformance";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanDuck.test.ts",
  line: 12,
  column: 3,
};

describe("AutoMovieMotionHumanDuck", () => {
  test("bowJoints lists a fresh chain from spine up to head, each joint the parent of the next", () => {
    const joints = Duck.bowJoints();
    assert.deepEqual(joints, ["spine", "chest", "upperChest", "neck", "head"]);
    assert.ok(joints.slice(1).every((bone, i) => AutoMovieHumanoidBoneParents[bone] === joints[i]));
    joints.push("hips");
    assert.equal(Duck.bowJoints().includes("hips"), false);
  });

  test("under declares a keepClear operation over head regions, admits in a program and refuses a passage the body cannot clear", () => {
    const edge = {
      type: "world" as const,
      transform: { position: { x: 0, y: 1.5, z: 0 }, rotation: { x: 1, y: 0, z: 0, w: 0 } },
    };
    const duck = Duck.under<"pass" | "rise">({ edge, start: "pass", end: "rise", margin: 0.05 });
    assert.deepEqual(duck, {
      type: "keepClear",
      props: {
        regions: ["crown", "forehead", "headBack"],
        obstacle: { type: "surface", frame: edge },
        gap: 0.05,
        start: "pass",
        end: "rise",
      },
    });

    const performance: IAutoMovieMotionPerformance = {
      type: "performance",
      id: "duck-under",
      location,
      performers: [
        humanPerformer(location, "a", [{
          name: "duck",
          law: {
            type: "human",
            timing: { type: "input" },
            base: { type: "entered", props: {} },
            parts: [{ type: "input", operation: "keepClear", name: "duck" }],
            policy: {},
          },
          binding: {
            timing: {
              phases: [
                { name: "wait", length: 0.6, fixed: true, event: false },
                { name: "pass", length: 0.8, fixed: true },
                { name: "rise", length: 1, fixed: true },
              ],
            },
            operands: { duck },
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
    // The keep only certifies: the body standing still cannot clear an edge
    // at head height, so the compiler refuses the passage.
    assert.ok(prepared.errors.some((error) => error.kind === "clearance"));
  });
});

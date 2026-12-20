import type { IAutoMovieCompilerLocation } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanCrossing as Crossing } from "./AutoMovieMotionHumanCrossing";
import { humanPerformer, motionSession } from "../../../../internal/test/motions/humanPerformance";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanCrossing.test.ts",
  line: 10,
  column: 3,
};

describe("AutoMovieMotionHumanCrossing", () => {
  for (const hand of ["left", "right"] as const) {
    test(`prepareVault declares a four-phase support crossing for the ${hand} palm and opposite foot`, () => {
      const timed = Crossing.prepareVault({
        kind: "vault",
        over: { prop: "bench", point: "surface" },
        palmDepth: 1 / 4,
        footDepth: 3 / 4,
        spread: 1 / 2,
        clearance: 1,
        landing: { trunk: { pitch: 0 } },
        hand,
      });

      assert.deepEqual(
        timed.clock.phases.map(({ name }) => name),
        ["planting", "palmBearing", "stepBearing", "throughLanded"],
      );
      assert.equal(timed.operation.type, "support");
      assert.equal(timed.operation.props.ends, "standing");
      assert.equal(timed.operation.props.contacts.length, 6);
      assert.deepEqual(timed.operation.props.keys, [{ time: "end", posture: { trunk: { pitch: 0 } } }]);

      const opposite = hand === "left" ? "right" : "left";
      const palm = timed.operation.props.contacts.find(
        (c) => c.effector.type === "hand" && c.effector.side === hand,
      );
      const step = timed.operation.props.contacts.find(
        (c) => c.effector.type === "foot" && c.effector.side === opposite && c.start === "stepBearing",
      );
      assert.ok(palm !== undefined && palm.start === "palmBearing" && palm.end === "end");
      assert.ok(step !== undefined && step.end === "throughLanded");

      const [action] = humanPerformer(location, "a", [{
        name: "vault",
        law: {
          type: "human",
          timing: { type: "input" },
          base: { type: "input", operation: "support", name: "vault" },
          parts: [],
          policy: {},
        },
        binding: { timing: timed.clock, operands: { vault: timed.operation } },
      }]).actions;
      assert.ok(action?.program.type === "program");
      const compiled = motionSession().motion.program(action.program);
      if (!compiled.success) assert.fail(JSON.stringify(compiled.errors));
    });
  }
});

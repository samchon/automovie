import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionPerformance,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanDefaults as Defaults } from "../../../../index";
import { humanPerformer, motionSession } from "../../../../internal/test/motions/humanPerformance";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanDefaults.test.ts",
  line: 10,
  column: 3,
};

describe("AutoMovieMotionHumanDefaults", () => {
  test("value, number and override declare default queries, scalar lengths and cited overrides", () => {
    assert.deepEqual(Defaults.value({ key: "cut.smooth" }), {
      type: "default",
      props: { key: "cut.smooth" },
    });
    assert.deepEqual(Defaults.value({ key: "grip.load", load: 12 }), {
      type: "default",
      props: { key: "grip.load", load: 12 },
    });

    const length = Defaults.number({ key: "cut.smooth" });
    assert.deepEqual(length, { type: "default", key: "cut.smooth" });

    const cited = Defaults.override({
      overrides: [
        { key: "cut.smooth", value: 1.25, citation: "measured stage transition" },
        { key: "reach.recourse", value: ["step"], citation: "measured ladder" },
      ],
    });
    assert.deepEqual(cited, {
      type: "defaults",
      props: {
        overrides: [
          { key: "cut.smooth", value: 1.25, citation: "measured stage transition" },
          { key: "reach.recourse", value: ["step"], citation: "measured ladder" },
        ],
      },
    });

    const performance: IAutoMovieMotionPerformance = {
      type: "performance",
      id: "defaults-hold",
      location,
      performers: [
        humanPerformer(location, "a", [{
          name: "hold",
          law: {
            type: "human",
            timing: { type: "input" },
            base: { type: "entered", props: {} },
            parts: [{ type: "input", operation: "defaults", name: "overrides" }],
            policy: {},
          },
          binding: {
            timing: { phases: [{ name: "hold", length, fixed: true }] },
            operands: { overrides: cited },
          },
        }]),
      ],
    };
    const action = performance.performers[0]!.actions[0]!;
    assert.ok(action.program.type === "program");
    const compiled = motionSession().motion.author.program(action.program);
    if (!compiled.success) assert.fail(JSON.stringify(compiled.errors));

    const prepared = motionSession().motion.author.prepare(performance);
    assert.equal(prepared.success, false);
    assert.ok(prepared.errors.some((error) => error.kind === "service"));
  });
});

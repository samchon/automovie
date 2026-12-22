import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionPerformance,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanBase as Base } from "../locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanEntry as Entry } from "./AutoMovieMotionHumanEntry";
import { humanPerformer, motionSession } from "../../../../internal/test/motions/humanPerformance";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/primitives/human/authoring/navigation/AutoMovieMotionHumanEntry.test.ts",
  line: 14,
  column: 3,
};

function performanceWith(require: IAutoMovieMotionHumanBase.IEntryRequirement): IAutoMovieMotionPerformance {
  return {
    type: "performance",
    id: "entry-check",
    location,
    performers: [
      humanPerformer(location, "a", [{
        name: "hold",
        law: {
          type: "human",
          timing: { type: "input" },
          base: Base.entered({ require }),
          parts: [],
          policy: {},
        },
        binding: { timing: { phases: [{ name: "hold", length: 0.5, fixed: true }] } },
      }]),
    ],
  };
}

describe("AutoMovieMotionHumanEntry", () => {
  test("base admits a matching standing entry and refuses an incompatible base", () => {
    assert.deepEqual(Entry.base(["standing", "seated"]), { base: ["standing", "seated"] });
    const admitted = motionSession().motion.author.prepare(performanceWith(Entry.base(["standing", "seated"])));
    if (!admitted.success) assert.fail(JSON.stringify(admitted.errors));

    const refused = motionSession().motion.author.prepare(performanceWith(Entry.base(["seated"])));
    assert.equal(refused.success, false);
    assert.equal(refused.errors[0]?.kind, "parameter");
  });

  test("planted, held, free and partner build entry requirements that admit in human programs", () => {
    const requirements: readonly IAutoMovieMotionHumanBase.IEntryRequirement[] = [
      Entry.planted(),
      Entry.planted(["left"]),
      Entry.held({ prop: "cup" }),
      Entry.held({ prop: "cup", side: "left" }),
      Entry.free(["left", "right"]),
      Entry.partner({ partner: "b" }),
    ];
    assert.deepEqual(requirements, [
      { planted: ["left", "right"] },
      { planted: ["left"] },
      { held: [{ prop: "cup" }] },
      { held: [{ prop: "cup", side: "left" }] },
      { free: ["left", "right"] },
      { partner: [{ partner: "b" }] },
    ]);
    for (const require of requirements) {
      const [action] = performanceWith(require).performers[0]!.actions;
      assert.ok(action?.program.type === "program");
      const compiled = motionSession().motion.author.program(action.program);
      if (!compiled.success) assert.fail(JSON.stringify(compiled.errors));
    }
  });
});

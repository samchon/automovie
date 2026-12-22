import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanBalance } from "./AutoMovieMotionHumanBalance";
import { humanPerformer, motionSession } from "../../../../internal/test/motions/humanPerformance";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/primitives/human/authoring/balance/AutoMovieMotionHumanBalance.test.ts",
  line: 17,
  column: 3,
};

function admit<Phase extends string>(
  operation: IAutoMovieMotionHumanOperand<Phase | "start" | "end">,
  phases: readonly IAutoMovieMotionHumanPhases.IPhase<Phase>[],
): void {
  const [action] = humanPerformer(location, "a", [
    {
      name: operation.type,
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "entered", props: {} },
        parts: [{ type: "input", operation: operation.type, name: "balance" }],
        policy: {},
      },
      binding: { timing: { phases }, operands: { balance: operation } },
    },
  ]).actions;
  assert.ok(action?.program.type === "program");
  const result = motionSession().motion.author.program(action.program);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
}

describe("AutoMovieMotionHumanBalance declarations", () => {
  test("lateralShift preserves signed distance and rise/fall windows on the declared clock", () => {
    const phases = [
      { name: "move", length: 0.8, fixed: true, event: false },
      { name: "shifted", length: 0.5, fixed: true, event: false },
      { name: "return", length: 0.8, fixed: true, event: false },
    ] as const;
    const left = AutoMovieMotionHumanBalance.lateralShift({
      by: 0.1,
      start: "start",
      end: "end",
      rise: { start: "start", end: "shifted" },
      fall: { start: "return", end: "end" },
    });
    const right = AutoMovieMotionHumanBalance.lateralShift({
      by: -0.1,
      start: "start",
      end: "end",
      rise: { start: "start", end: "shifted" },
      fall: { start: "return", end: "end" },
    });
    assert.equal(left.type, "trunkLean");
    assert.equal(left.props.shift, 0.1);
    assert.equal(right.props.shift, -0.1);
    admit(left, phases);
    admit(right, phases);
  });
});

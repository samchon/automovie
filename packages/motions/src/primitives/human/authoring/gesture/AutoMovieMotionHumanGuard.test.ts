import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerLocation,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanGuard } from "./AutoMovieMotionHumanGuard";
import { humanPerformer, motionSession } from "../../../../internal/test/motions/humanPerformance";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/primitives/human/authoring/gesture/AutoMovieMotionHumanGuard.test.ts",
  line: 16,
  column: 3,
};

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;

function mark(x: number, y: number, z: number): IAutoMovieMotionFrameTarget {
  return { type: "world", transform: { position: { x, y, z }, rotation: IDENTITY } };
}

const STANCE_TARGETS: AutoMovieMotionHumanGuard.ITake<string>["targets"] = {
  left: { lead: mark(0.15, 0, 0.3), rear: mark(-0.15, 0, -0.25), turn: -25 },
  right: { lead: mark(-0.15, 0, 0.3), rear: mark(0.15, 0, -0.25), turn: 25 },
};

const GLOVE_TARGETS: AutoMovieMotionHumanGuard.IHold<string>["targets"] = {
  left: { lead: { fist: mark(0.15, 1.45, 0.35) }, rear: { fist: mark(-0.15, 1.45, 0.25) } },
  right: { lead: { fist: mark(-0.15, 1.45, 0.35) }, rear: { fist: mark(0.15, 1.45, 0.25) } },
};

const LONE: IAutoMovieMotionHumanVariation.IRange = {
  key: "guard.test.lone",
  novice: 0.45,
  elite: 0.3,
  unit: "s",
  source: { type: "provisional", missing: "a case input, not a law" },
};
const SAME: IAutoMovieMotionHumanVariation.IRange = { ...LONE, key: "guard.test.same", novice: 0.6, elite: 0.5 };
const ALTERNATING: IAutoMovieMotionHumanVariation.IRange = { ...LONE, key: "guard.test.alternating", novice: 0.4, elite: 0.35 };

function admit(
  operations: readonly IAutoMovieMotionHumanOperand<string>[],
  phases: readonly IAutoMovieMotionHumanPhases.IPhase<string>[],
): void {
  const [action] = humanPerformer(location, "a", [
    {
      name: "guard",
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "entered", props: {} },
        parts: [{ type: "inputs", name: "guard", over: ["base"] }],
        policy: {},
      },
      binding: { timing: { phases }, groups: { guard: operations } },
    },
  ]).actions;
  assert.ok(action?.program.type === "program");
  const result = motionSession().motion.author.program(action.program);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
}

describe("AutoMovieMotionHumanGuard", () => {
  test("take declares rear-then-lead footwork, neck tuck and trunk turn for explicit or entered lead", (): void => {
    const phases = [
      { name: "rear", length: 0.3, fixed: true, event: false },
      { name: "lead", length: 0.3, fixed: true },
      { name: "set", length: 0.6, fixed: true },
    ];
    for (const lead of ["left", "right", undefined] as const) {
      const ops = AutoMovieMotionHumanGuard.take<string>({
        start: "start",
        time: "lead",
        end: "set",
        holdEnd: "end",
        lead,
        targets: STANCE_TARGETS,
        depth: { type: "knee", degrees: 15 },
        tuck: 12,
        lift: 0.04,
      });
      assert.equal(ops.length, 3);
      if (lead === undefined) {
        assert.equal(ops[0]?.type, "sided");
        assert.equal(ops[2]?.type, "sided");
      } else {
        assert.equal(ops[0]?.type, "footwork");
        if (ops[0]?.type === "footwork") {
          assert.equal(ops[0].props.steps[0]?.side, lead === "left" ? "right" : "left");
          assert.equal(ops[0].props.steps[1]?.side, lead);
          assert.equal(ops[0].props.lift, 0.04);
        }
        assert.equal(ops[2]?.type, "trunkTurn");
      }
      admit(ops, phases);
    }
  });

  test("hold declares both-hand or single-hand live fist goals for explicit or entered lead", (): void => {
    const phases = [
      { name: "rise", length: 0.5, fixed: true },
      { name: "set", length: 0.5, fixed: true },
    ];
    const cases: readonly [AutoMovieHumanSide | undefined, "lead" | "rear" | AutoMovieHumanSide | undefined, string][] = [
      ["left", undefined, "reachBoth"],
      ["right", "lead", "reachArm"],
      ["right", "rear", "reachArm"],
      ["right", "left", "reachArm"],
      [undefined, "lead", "sided"],
    ];
    for (const [lead, hand, expected] of cases) {
      const op = AutoMovieMotionHumanGuard.hold<string>({
        start: "start",
        ready: "set",
        end: "end",
        lead,
        hand,
        targets: GLOVE_TARGETS,
      });
      assert.equal(op.type, expected);
      admit([op], phases);
    }
  });

  test("stance, opponent and delivery build symbolic rules, virtual targets and combination timing", (): void => {
    assert.deepEqual(AutoMovieMotionHumanGuard.stance("lead"), { type: "stance", foot: "lead" });
    assert.deepEqual(AutoMovieMotionHumanGuard.stance("rear"), { type: "stance", foot: "rear" });
    assert.deepEqual(AutoMovieMotionHumanGuard.opponent({ line: "high" }), {
      type: "surfacePatch",
      of: { kind: "none", line: "high" },
      placement: { type: "offset", up: 0, out: 0 },
    });
    const timing = AutoMovieMotionHumanGuard.delivery({
      family: "punch",
      contact: "impact",
      side: AutoMovieMotionHumanGuard.stance("lead"),
      lone: LONE,
      intervals: { same: SAME, alternating: ALTERNATING },
      least: 0.1,
    });
    assert.equal(timing.type, "entered");
    assert.equal(timing.family, "punch");
    assert.equal(timing.event, "impact");
    assert.equal(timing.least, 0.1);
    admit([], [
      { name: "deliver", length: timing, event: false },
      { name: "impact", length: 0.3 },
    ]);
  });
});

import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanForce } from "./AutoMovieMotionHumanForce";
import { humanPerformer, motionSession } from "../../../../internal/test/motions/humanPerformance";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/primitives/human/authoring/balance/AutoMovieMotionHumanForce.test.ts",
  line: 17,
  column: 3,
};

function world(position: IAutoMovieVector3): IAutoMovieMotionFrameTargetWorld {
  return {
    type: "world",
    transform: { position, rotation: IDENTITY },
  };
}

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
        parts: [{ type: "input", operation: operation.type, name: "force" }],
        policy: {},
      },
      binding: { timing: { phases }, operands: { force: operation } },
    },
  ]).actions;
  assert.ok(action?.program.type === "program");
  const result = motionSession().motion.author.program(action.program);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
}

describe("AutoMovieMotionHumanForce declarations", () => {
  test("pull and unbalance bind partner force windows over the declared sites and direction", () => {
    const phases = [{ name: "pull", length: 1, fixed: true, event: false }] as const;
    const direction: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
    const pull = AutoMovieMotionHumanForce.pull({
      subject: "b",
      sites: ["palmRight"],
      at: world({ x: 0, y: 1.0, z: 0.25 }),
      direction,
      force: 80,
      start: "start",
      end: "end",
    });
    const unbalance = AutoMovieMotionHumanForce.unbalance({
      subject: "b",
      sites: ["palmRight"],
      at: world({ x: 0, y: 1.0, z: 0.25 }),
      direction,
      start: "start",
      end: "end",
    });
    assert.equal(pull.type, "exertForce");
    assert.equal(pull.props.force, 80);
    assert.equal(unbalance.type, "exertForce");
    assert.equal(unbalance.props.subject, "b");
    admit(pull, phases);
    admit(unbalance, phases);
  });

  test("enter and pivot bind partner fulcrum and contact regions on the declared clock", () => {
    const enter = AutoMovieMotionHumanForce.enter({
      partner: "b",
      fulcrum: "hipRight",
      on: "abdomen",
      start: "start",
      end: "end",
    });
    const pivot = AutoMovieMotionHumanForce.pivot({
      by: "b",
      fulcrum: "hipRight",
      on: "abdomen",
      start: "start",
      end: "end",
    });
    assert.equal(enter.type, "nestle");
    assert.equal(enter.props.region, "hipRight");
    assert.equal(enter.props.partnerRegion, "abdomen");
    assert.equal(pivot.type, "answerForce");
    assert.equal(pivot.props.over?.by, "b");
    admit(enter, [{ name: "enter", length: 1, fixed: true, event: false }]);
    admit(pivot, [{ name: "turn", length: 2, fixed: true, event: false }]);
  });

  test("respond declares absorb, step and drawn outcomes with impulse or push inputs", () => {
    const phases = [{ name: "answer", length: 3, fixed: true, event: false }] as const;
    const absorb = AutoMovieMotionHumanForce.respond({
      start: "start",
      end: "end",
      outcome: "absorb",
      impulse: { x: 0, y: 0, z: 5 },
    });
    const step = AutoMovieMotionHumanForce.respond({
      start: "start",
      end: "end",
      outcome: "step",
      push: { speed: 0.8, from: world({ x: 0, y: 1.0, z: 1.0 }) },
    });
    const drawn = AutoMovieMotionHumanForce.respond({
      start: "start",
      end: "end",
      outcome: "drawn",
      impulse: { x: 0, y: 0, z: 5 },
    });
    for (const op of [absorb, step, drawn]) {
      assert.equal(op.type, "answerForce");
      admit(op, phases);
    }
  });
});

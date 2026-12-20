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

import { AutoMovieMotionHumanBalance } from "./AutoMovieMotionHumanBalance";
import { humanPerformer, motionSession } from "../../../../internal/test/motions/humanPerformance";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/primitives/human/authoring/balance/AutoMovieMotionHumanBalance.test.ts",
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
        parts: [{ type: "input", operation: operation.type, name: "balance" }],
        policy: {},
      },
      binding: { timing: { phases }, operands: { balance: operation } },
    },
  ]).actions;
  assert.ok(action?.program.type === "program");
  const result = motionSession().motion.program(action.program);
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
    assert.equal(left.type, "balanceLateralShift");
    assert.equal(left.props.by, 0.1);
    assert.equal(right.props.by, -0.1);
    admit(left, phases);
    admit(right, phases);
  });

  test("keep declares hips, trunk and zero-weight balance constraints with optional ramps", () => {
    const phases = [{ name: "hold", length: 1, fixed: true, event: false }] as const;
    const hips = AutoMovieMotionHumanBalance.keep({
      by: "hips",
      weight: 1,
      ramp: { in: 0.1, out: 0.1 },
      start: "start",
      end: "end",
    });
    const trunk = AutoMovieMotionHumanBalance.keep({
      by: "trunk",
      weight: 1,
      ramp: { in: 0.1, out: 0.1 },
      start: "start",
      end: "end",
    });
    const zero = AutoMovieMotionHumanBalance.keep({
      weight: 0,
      start: "start",
      end: "end",
    });
    assert.equal(hips.type, "balanceKeep");
    assert.equal(hips.props.by, "hips");
    assert.equal(trunk.props.by, "trunk");
    assert.equal(zero.props.weight, 0);
    for (const op of [hips, trunk, zero]) admit(op, phases);
  });

  test("leanInto declares force, weight and partner-load balance requests by root or trunk", () => {
    const phases = [{ name: "hold", length: 1.2, fixed: true, event: false }] as const;
    const force = {
      type: "force" as const,
      newtons: { x: 0, y: 0, z: -40 },
      at: world({ x: 0, y: 1.2, z: 0.3 }),
    };
    const rootLean = AutoMovieMotionHumanBalance.leanInto({
      force,
      start: "start",
      end: "end",
      by: "root",
    });
    const trunkLean = AutoMovieMotionHumanBalance.leanInto({
      force,
      start: "start",
      end: "end",
      by: "trunk",
    });
    const weightLean = AutoMovieMotionHumanBalance.leanInto({
      force: {
        type: "weight",
        share: 0.1,
        at: [world({ x: 0.25, y: 1.0, z: 0 })],
      },
      start: "start",
      end: "end",
      by: "root",
    });
    const loadLean = AutoMovieMotionHumanBalance.leanInto({
      force: {
        type: "load",
        subject: "b",
        through: world({ x: 0, y: 1.0, z: 0.2 }),
      },
      start: "start",
      end: "end",
      by: "root",
    });
    for (const op of [rootLean, trunkLean, weightLean, loadLean]) {
      assert.equal(op.type, "balanceLeanInto");
      admit(op, phases);
    }
  });
});

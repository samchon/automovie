import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionPerformance,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanWarp as Warp } from "../../../../index";
import { humanPerformer, motionSession } from "../../../../internal/test/motions/humanPerformance";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanWarp.test.ts",
  line: 14,
  column: 3,
};

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;

type Phase = "travel" | "land";
type Instant = Phase | "start" | "end";

function world(position: IAutoMovieVector3): IAutoMovieMotionFrameTarget {
  return { type: "world", transform: { position, rotation: IDENTITY } };
}

function admit(operation: IAutoMovieMotionHumanOperand<Instant>): IAutoMovieMotionPerformance {
  const performance: IAutoMovieMotionPerformance = {
    type: "performance",
    id: `warp-${operation.type}`,
    location,
    performers: [
      humanPerformer(location, "a", [{
        name: operation.type,
        law: {
          type: "human",
          timing: { type: "input" },
          base: { type: "input", operation: operation.type, name: "warp" },
          parts: [],
          policy: {},
        },
        binding: {
          timing: {
            phases: [
              { name: "travel", length: 0.5, fixed: true },
              { name: "land", length: 0.5, fixed: true },
            ],
          },
          operands: { warp: operation },
        },
      }]),
    ],
  };
  const action = performance.performers[0]!.actions[0]!;
  assert.ok(action.program.type === "program");
  const compiled = motionSession().motion.program(action.program);
  if (!compiled.success) assert.fail(JSON.stringify(compiled.errors));
  return performance;
}

describe("AutoMovieMotionHumanWarp", () => {
  test("root declares displace, skew and masked root warps that admit in motion programs", () => {
    const target = world({ x: 0.25, y: 0, z: 0 });
    const displace = Warp.root<Instant>({ target, start: "start", time: "land" });
    assert.deepEqual(displace, { type: "warpRoot", props: { target, start: "start", time: "land" } });

    const skew = Warp.root<Instant>({
      target,
      start: "start",
      time: "land",
      mode: "skew",
      mask: { translation: { x: 1, y: 0, z: 1 } },
    });
    assert.equal(skew.props.mode, "skew");
    assert.deepEqual(skew.props.mask, { translation: { x: 1, y: 0, z: 1 } });

    const performance = admit(displace);
    admit(skew);
    const prepared = motionSession().motion.prepare(performance);
    assert.equal(prepared.success, false);
    assert.ok(prepared.errors.some((error) => error.kind === "service"));
  });

  test("effector declares world and root-frame limb warps that admit in motion programs", () => {
    const target = world({ x: 0.2, y: 1.1, z: 0.4 });
    const declared = Warp.effector<Instant>({
      effector: { type: "hand", side: "right", surface: "wrist" },
      target,
      start: "start",
      time: "land",
    });
    assert.equal(declared.type, "warpEffector");
    assert.deepEqual(declared.props.effector, { type: "hand", side: "right", surface: "wrist" });

    const skewed = Warp.effector<Instant>({
      effector: { type: "hand", side: "right", surface: "wrist" },
      target,
      start: "start",
      time: "land",
      mode: "skew",
      frame: "root",
    });
    assert.equal(skewed.props.mode, "skew");
    assert.equal(skewed.props.frame, "root");

    const performance = admit(declared);
    admit(skewed);
    const prepared = motionSession().motion.prepare(performance);
    assert.equal(prepared.success, false);
    assert.ok(prepared.errors.some((error) => error.kind === "service"));
  });
});

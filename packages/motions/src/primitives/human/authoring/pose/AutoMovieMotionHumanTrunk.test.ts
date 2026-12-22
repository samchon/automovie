import { nclose, vclose } from "@automovie/config";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionPerformance,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanTrunk as Trunk } from "../../../../index";
import { humanPerformer, motionSession, readPerformance } from "../../../../internal/test/motions/humanPerformance";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.test.ts",
  line: 14,
  column: 3,
};

type Phase = "settle" | "lean" | "held" | "release" | "rest";
type Instant = Phase | "start" | "end";

const PHASES = [
  { name: "settle", length: 0.4, fixed: true, event: false },
  { name: "lean", length: 0.8, fixed: true },
  { name: "held", length: 0.6, fixed: true },
  { name: "release", length: 0.8, fixed: true },
  { name: "rest", length: 0.4, fixed: true },
] as const;

const SPAN = {
  start: "lean",
  end: "rest",
  rise: { start: "lean", end: "held" },
  fall: { start: "release", end: "rest" },
} as const;

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;

function admit(operation: IAutoMovieMotionHumanOperand<Instant>): IAutoMovieMotionPerformance {
  const performance: IAutoMovieMotionPerformance = {
    type: "performance",
    id: `trunk-${operation.type}`,
    location,
    performers: [
      humanPerformer(location, "a", [{
        name: operation.type,
        law: {
          type: "human",
          timing: { type: "input" },
          base: { type: "entered", props: {} },
          parts: [{ type: "input", operation: operation.type, name: "trunk" }],
          policy: {},
        },
        binding: { timing: { phases: PHASES }, operands: { trunk: operation } },
      }]),
    ],
  };
  const [action] = performance.performers[0]!.actions;
  assert.ok(action?.program.type === "program");
  const compiled = motionSession().motion.author.program(action.program);
  if (!compiled.success) assert.fail(JSON.stringify(compiled.errors));
  return performance;
}

describe("AutoMovieMotionHumanTrunk", () => {
  test("lean, bow, turn and crouch hold their peak over stationary feet and recover", () => {
    const lean = Trunk.lean<Instant>({ ...SPAN, toward: { type: "heading", azimuth: 0 }, angle: 15, share: "hips" });
    assert.equal(lean.type, "trunkLean");
    assert.equal(lean.props.angle, 15);

    const bow = Trunk.bow<Instant>({ ...SPAN, angle: 25, back: 0.05 });
    assert.deepEqual(bow, {
      type: "trunkLean",
      props: { ...SPAN, angle: 25, toward: { type: "heading", azimuth: 0 }, share: "hips", shift: -0.05 },
    });

    const plainBow = Trunk.bow<Instant>({ ...SPAN, angle: 25 });
    assert.equal(plainBow.props.shift, undefined);

    const turn = Trunk.turn<Instant>({ ...SPAN, by: { type: "yaw", degrees: 30 }, righting: true });
    assert.equal(turn.type, "trunkTurn");
    assert.equal(turn.props.righting, true);

    const crouch = Trunk.crouch<Instant>({ ...SPAN, depth: { type: "knee", degrees: 70 }, pitch: 20 });
    assert.equal(crouch.type, "trunkCrouch");
    assert.deepEqual(crouch.props.depth, { type: "knee", degrees: 70 });

    const head = Trunk.head<Instant>({
      start: "lean",
      time: "held",
      holdEnd: "release",
      end: "rest",
      goal: {
        effector: { type: "head", point: "mouth" },
        target: { type: "world", transform: { position: { x: 0, y: 1.5, z: 0.25 }, rotation: IDENTITY } },
        align: "contact",
      },
    });
    assert.equal(head.type, "trunkHead");

    for (const op of [lean, bow, turn, crouch]) {
      const prepared = motionSession().motion.author.prepare(admit(op), {
        frames: ["hips", "chest", "head", "leftFoot", "rightFoot"].map((name) => ({
          type: "joint", performer: "a", path: [name],
        })),
      });
      if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
      const at = (time: number) => readPerformance(prepared.value, time).performers[0]!.frames.map((f) => f.world);
      const entry = at(0), peak = at(1.5);
      // Rigid pose composition at metre scale should introduce only roundoff.
      for (const time of [2.2, 1.5, 0.8, 3]) {
        const frames = at(time);
        for (const i of [3, 4]) assert.ok(vclose(frames[i]!.translation, entry[i]!.translation, 1e-12));
      }
      for (const [i, frame] of at(3).entries())
        assert.ok(vclose(frame.translation, entry[i]!.translation, 1e-12));
      if (op.type === "trunkTurn") {
        assert.ok(nclose(peak[1]!.rotation.y, Math.sin(Math.PI / 12), 1e-12));
        assert.ok(nclose(peak[2]!.rotation.y, entry[2]!.rotation.y, 1e-12));
        assert.ok(nclose(at(3)[1]!.rotation.y, entry[1]!.rotation.y, 1e-12));
      } else if (op.type === "trunkCrouch") {
        assert.ok(peak[0]!.translation.y < entry[0]!.translation.y);
      } else {
        assert.ok(peak[1]!.translation.z > entry[1]!.translation.z);
        if (op === bow) assert.ok(peak[0]!.translation.z < entry[0]!.translation.z);
      }
    }
    const unsupported = motionSession().motion.author.prepare(admit(head));
    assert.equal(unsupported.success, false);
    assert.ok(unsupported.errors.some((error) => error.kind === "service"));
    const excessive = motionSession().motion.author.prepare(admit(Trunk.turn<Instant>({
      ...SPAN, by: { type: "yaw", degrees: 100 },
    })));
    assert.equal(excessive.success, false);
    assert.ok(excessive.errors.some((error) => error.kind === "range"));
  });
});

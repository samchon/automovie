import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartLimb,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionPerformance,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanPose as Pose } from "../../../../index";
import { humanPerformer, motionSession, readPerformance } from "../../../../internal/test/motions/humanPerformance";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.test.ts",
  line: 16,
  column: 3,
};

const ONE_SECOND = [{ name: "move", length: 1, fixed: true, event: false }] as const;

function neutral(
  overrides: Partial<IAutoMovieMotionHumanPartLimb.IPosture> = {},
): IAutoMovieMotionHumanPartLimb.IPosture {
  return {
    root: { x: 0, y: 0, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: {},
    limbs: {},
    ...overrides,
  };
}

function performanceOf<P extends string>(
  operation: IAutoMovieMotionHumanOperand<P | "start" | "end">,
  phases: readonly IAutoMovieMotionHumanPhases.IPhase<P>[],
  asBase: boolean = true,
  at = { x: 0, y: 0, z: 0 },
): IAutoMovieMotionPerformance {
  const performance: IAutoMovieMotionPerformance = {
    type: "performance",
    id: `pose-${operation.type}`,
    location,
    performers: [
      humanPerformer(
        location,
        "a",
        [{
          name: operation.type,
          law: {
            type: "human",
            timing: { type: "input" },
            base: asBase
              ? { type: "input", operation: operation.type, name: "pose" }
              : { type: "entered", props: {} },
            parts: asBase ? [] : [{ type: "input", operation: operation.type, name: "pose" }],
            policy: {},
          },
          binding: { timing: { phases }, operands: { pose: operation } },
        }],
        { position: at, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      ),
    ],
  };
  const [action] = performance.performers[0]!.actions;
  assert.ok(action?.program.type === "program");
  const compiled = motionSession().motion.author.program(action.program);
  if (!compiled.success) assert.fail(JSON.stringify(compiled.errors));
  return performance;
}

describe("AutoMovieMotionHumanPose", () => {
  test("keys moves the root and clinical joints through ordered keys, replays deterministically and refuses out-of-order keys", () => {
    const declared = Pose.keys<"move" | "start" | "end">({
      frame: "entry",
      keys: [
        { time: "start", posture: neutral({ joints: { head: [0, 0, 0] } }) },
        { time: "end", posture: neutral({ root: { x: 0.4, y: 0.1, z: 0 }, yaw: 30, joints: { head: [20, 0, 0] } }) },
      ],
    });
    assert.equal(declared.type, "poseKeys");
    const performance = performanceOf(declared, ONE_SECOND);
    const first = motionSession().motion.author.prepare(performance);
    const second = motionSession().motion.author.prepare(performance);
    if (!first.success) assert.fail(JSON.stringify(first.errors));
    if (!second.success) assert.fail(JSON.stringify(second.errors));

    const start = readPerformance(first.value, 0).performers[0]!;
    const mid = readPerformance(first.value, 0.5).performers[0]!;
    const end = readPerformance(first.value, 1).performers[0]!;
    assert.ok(Math.abs(end.root.position.x - start.root.position.x - 0.4) < 1e-6);
    assert.ok(Math.abs(end.root.position.y - start.root.position.y - 0.1) < 1e-6);
    const headEnd = end.motion?.pose.joints.find(({ bone }) => bone === "head");
    assert.ok(headEnd !== undefined && Math.abs((headEnd.flexion ?? 0) - 20) < 1e-6);
    assert.deepEqual(mid.root, readPerformance(second.value, 0.5).performers[0]!.root);

    const reversed = motionSession().motion.author.prepare(
      performanceOf(
        Pose.keys<"move" | "start" | "end">({
          frame: "entry",
          keys: [
            { time: "end", posture: neutral() },
            { time: "start", posture: neutral() },
          ],
        }),
        ONE_SECOND,
      ),
    );
    assert.equal(reversed.success, false);
  });

  test("root writes only the root channel in world or entry frames and leaves joints unchanged", () => {
    const declared = Pose.root<"move" | "start" | "end">({
      frame: "entry",
      keys: [
        { time: "start", posture: neutral() },
        { time: "end", posture: neutral({ root: { x: 0, y: 0, z: 0.5 }, joints: { head: [25, 0, 0] } }) },
      ],
    });
    assert.deepEqual(declared.props.channels, ["root"]);
    const prepared = motionSession().motion.author.prepare(
      performanceOf(declared, ONE_SECOND, true, { x: 2, y: 0, z: 0 }),
    );
    if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
    const start = readPerformance(prepared.value, 0).performers[0]!;
    const end = readPerformance(prepared.value, 1).performers[0]!;
    assert.ok(
      AutoMovieGeometryVector3.distance(end.root.position, {
        x: start.root.position.x,
        y: start.root.position.y,
        z: start.root.position.z + 0.5,
      }) <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
    );
    assert.equal(end.motion?.pose.joints.find(({ bone }) => bone === "head")?.flexion ?? 0, 0);
  });

  test("exercise emits entry-frame poseKeys for keyed lift shapes and support when bearing contacts are declared", () => {
    const posture = { pitch: 0, roll: 0, yaw: 0, joints: {}, lift: 0 };
    const unsupported = Pose.exercise<"up" | "top" | "end">({
      keys: [
        { time: "up", posture },
        { time: "top", posture: { ...posture, lift: 0.1 } },
        { time: "end", posture: { ...posture, lift: 0.1 } },
      ],
    });
    assert.equal(unsupported.type, "poseKeys");
    assert.equal(unsupported.props.frame, "entry");
    assert.equal(unsupported.props.keys[1]?.lift, 0.1);
    performanceOf(unsupported, [
      { name: "up", length: 0.5, fixed: true, event: false },
      { name: "top", length: 0.5, fixed: true },
    ]);

    const supported = Pose.exercise<"up" | "end">({
      keys: [{ time: "up", posture }, { time: "end", posture }],
      support: { contacts: [] },
    });
    assert.equal(supported.type, "support");
    performanceOf(supported, [{ name: "up", length: 1, fixed: true }]);
  });

  test("add blends additive joint pulses over stationary and moving tracks and refuses coupled or out-of-range additions", () => {
    const added = Pose.add<"raise" | "hold" | "start" | "end">({
      start: "start",
      end: "end",
      angles: { leftHand: [25, -10, 0], leftFoot: [8, 0, 0] },
    });
    assert.equal(added.type, "add");
    assert.deepEqual(added.props.angles, { leftHand: [25, -10, 0], leftFoot: [8, 0, 0] });
    const performance = performanceOf(
      added,
      [
        { name: "raise", length: 0.5, fixed: true, event: false },
        { name: "hold", length: 0.5, fixed: true },
      ],
      false,
    );
    const prepared = motionSession().motion.author.prepare(performance);
    if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
    const startHand = readPerformance(prepared.value, 0).performers[0]!.motion?.pose.joints.find(({ bone }) => bone === "leftHand");
    const peak = readPerformance(prepared.value, 0.5).performers[0]!.motion?.pose.joints;
    const peakHand = peak?.find(({ bone }) => bone === "leftHand");
    const peakFoot = peak?.find(({ bone }) => bone === "leftFoot");
    const endHand = readPerformance(prepared.value, 1).performers[0]!.motion?.pose.joints.find(({ bone }) => bone === "leftHand");
    assert.ok(Math.abs(startHand?.flexion ?? 0) < 1e-6);
    assert.ok(peakHand !== undefined && Math.abs((peakHand.flexion ?? 0) - 25) < 1e-6);
    assert.ok(Math.abs((peakHand.abduction ?? 0) - -10) < 1e-6);
    assert.ok(peakFoot !== undefined && Math.abs((peakFoot.flexion ?? 0) - 8) < 1e-6);
    assert.ok(Math.abs(endHand?.flexion ?? 0) < 1e-6);

    // Live overlapping additive blend over a moving poseKeys track sums base + delta.
    const baseKeys = Pose.keys<"move" | "start" | "end">({
      frame: "entry",
      keys: [
        { time: "start", posture: neutral({ joints: { leftHand: [10, 0, 0] } }) },
        { time: "end", posture: neutral({ joints: { leftHand: [30, 0, 0] } }) },
      ],
    });
    const pulse = Pose.add<"move" | "start" | "end">({
      start: "start",
      end: "end",
      angles: { leftHand: [15, -5, 0] },
    });
    const layered: IAutoMovieMotionPerformance = {
      type: "performance",
      id: "pose-add-overlap",
      location,
      performers: [
        humanPerformer(
          location,
          "a",
          [{
            name: "layeredAdd",
            law: {
              type: "human",
              timing: { type: "input" },
              base: { type: "input", operation: "poseKeys", name: "base" },
              parts: [{ type: "input", operation: "add", name: "pulse", over: ["base"] }],
              policy: {},
            },
            binding: { timing: { phases: ONE_SECOND }, operands: { base: baseKeys, pulse } },
          }],
          { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        ),
      ],
    };
    const layeredPrepared = motionSession().motion.author.prepare(layered);
    if (!layeredPrepared.success) assert.fail(JSON.stringify(layeredPrepared.errors));
    const layeredMid = readPerformance(layeredPrepared.value, 0.5).performers[0]!.motion?.pose.joints.find(
      ({ bone }) => bone === "leftHand",
    );
    // Base is 20° at midpoint and pulse is at full peak (+15°, -5°).
    assert.ok(layeredMid !== undefined && Math.abs((layeredMid.flexion ?? 0) - 35) < 1e-6, String(layeredMid?.flexion));
    assert.ok(Math.abs((layeredMid.abduction ?? 0) - -5) < 1e-6, String(layeredMid?.abduction));

    // Coupled swing-twist joint additions within clinical ROM are certified.
    const coupled = motionSession().motion.author.prepare(
      performanceOf(
        Pose.add<"move" | "start" | "end">({ start: "start", end: "end", angles: { leftUpperArm: [20, 0, 0] } }),
        ONE_SECOND,
        false,
      ),
    );
    if (!coupled.success) assert.fail(JSON.stringify(coupled.errors));
    const coupledMid = readPerformance(coupled.value, 0.5).performers[0]!.motion?.pose.joints.find(
      ({ bone }) => bone === "leftUpperArm",
    );
    assert.ok(coupledMid !== undefined && Math.abs((coupledMid.flexion ?? 0) - 20) < 1e-6, String(coupledMid?.flexion));

    // Negative: out-of-range coupled swing-twist joint additions remain refused as range.
    const coupledOutOfRange = motionSession().motion.author.prepare(
      performanceOf(
        Pose.add<"move" | "start" | "end">({ start: "start", end: "end", angles: { leftUpperArm: [20, 0, 160] } }),
        ONE_SECOND,
        false,
      ),
    );
    assert.equal(coupledOutOfRange.success, false);
    assert.ok(coupledOutOfRange.errors.some((error) => error.kind === "range"));

    // Negative: out-of-range joint additions remain refused as range.
    const outOfRange = motionSession().motion.author.prepare(
      performanceOf(
        Pose.add<"move" | "start" | "end">({ start: "start", end: "end", angles: { leftHand: [120, 0, 0] } }),
        ONE_SECOND,
        false,
      ),
    );
    assert.equal(outOfRange.success, false);
    assert.ok(outOfRange.errors.some((error) => error.kind === "range"));
  });
});

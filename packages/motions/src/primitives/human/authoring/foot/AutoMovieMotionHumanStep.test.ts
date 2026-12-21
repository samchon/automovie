import { AutoMovieArchetypeKerb } from "@automovie/archetypes";
import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionPerformance,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import {
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanStep as Step,
} from "../../../../index";
import { humanPerformer, motionSession, readPerformance } from "../../../../internal/test/motions/humanPerformance";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.test.ts",
  line: 21,
  column: 3,
};

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

function world(
  position: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion = IDENTITY,
): IAutoMovieMotionFrameTargetWorld {
  return { type: "world", transform: { position, rotation } };
}

function admit<P extends string>(
  operation: IAutoMovieMotionHumanOperand<P | "start" | "end">,
  phases: readonly IAutoMovieMotionHumanPhases.IPhase<P>[],
  options: { asBase?: boolean; props?: readonly IAutoMovieMotionPerformance.IProp[] } = {},
): IAutoMovieMotionPerformance {
  const asBase = options.asBase ?? true;
  const performance: IAutoMovieMotionPerformance = {
    type: "performance",
    id: `step-${operation.type}`,
    location,
    ...(options.props === undefined ? {} : { props: options.props }),
    performers: [
      humanPerformer(location, "a", [{
        name: operation.type,
        law: {
          type: "human",
          timing: { type: "input" },
          base: asBase
            ? { type: "input", operation: operation.type, name: "step" }
            : { type: "entered", props: {} },
          parts: asBase ? [] : [{ type: "input", operation: operation.type, name: "step" }],
          policy: {},
        },
        binding: { timing: { phases }, operands: { step: operation } },
      }]),
    ],
  };
  const action = performance.performers[0]!.actions[0]!;
  assert.ok(action.program.type === "program");
  const compiled = motionSession().motion.program(action.program);
  if (!compiled.success) assert.fail(JSON.stringify(compiled.errors));
  return performance;
}

describe("AutoMovieMotionHumanStep", () => {
  test("over and measureOver cross a kerb and land both feet beyond it", () => {
    const kerb = AutoMovieMotionHumanObject.prop({
      id: "kerb",
      location,
      subject: AutoMovieArchetypeKerb.create({ location, kind: "kerb", height: 0.1 }),
      frame: { position: { x: 0, y: 0, z: 0.405 }, rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(180) },
      fixed: true,
    });
    const over = Step.over<"leadToeOff" | "leadContact" | "trailToeOff" | "trailContact">({
      obstacle: "kerb",
      lead: "left",
      advance: 0.7,
      timing: { prepare: 0.1, leadSwing: 0.4, transfer: 0.2, trailSwing: 0.4, settle: 0.2 },
      times: {
        leadToeOff: "leadToeOff",
        leadContact: "leadContact",
        trailToeOff: "trailToeOff",
        trailContact: "trailContact",
      },
    });
    const phases = [
      { name: "leadToeOff", length: Step.measureOver(over, { start: "leadToeOff", end: "leadContact" }), fixed: true, event: false },
      { name: "leadContact", length: 0.2, fixed: true, event: false },
      { name: "trailToeOff", length: Step.measureOver(over, { start: "trailToeOff", end: "trailContact" }), fixed: true, event: false },
      { name: "trailContact", length: 0.2, fixed: true, event: false },
    ] as const;
    const performance = admit(over, phases, { props: [kerb] });
    const prepared = motionSession().motion.prepare(performance, {
      frames: [
        { type: "site", performer: "a", path: ["soleLeft"] },
        { type: "site", performer: "a", path: ["soleRight"] },
      ],
    });
    if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
    assert.equal(prepared.value.actions[0]?.exitBase, "standing");
    const sample = readPerformance(prepared.value, prepared.value.interval.end);
    for (const site of ["soleLeft", "soleRight"] as const) {
      const frame = sample.performers[0]!.frames.find((row) => row.type === "site" && row.path[0] === site);
      assert.ok(frame !== undefined && frame.world.translation.z > 0.55, `${site}: ${frame?.world.translation.z}`);
    }
  });

  test("cross steps the chosen foot behind and across the standing foot on both sides", () => {
    const phases = [
      { name: "ready", length: 0.2, fixed: true, event: false },
      { name: "leave", length: 0.4, fixed: true, event: false },
      { name: "land", length: 0.4, fixed: true, event: false },
    ] as const;
    for (const side of ["left", "right"] as const) {
      const operation = Step.cross<"ready" | "leave" | "land" | "start" | "end">({
        side,
        by: 0.15,
        start: "start",
        leave: "leave",
        time: "land",
      });
      const performance = admit(operation, phases);
      const prepared = motionSession().motion.prepare(performance, {
        frames: [
          { type: "site", performer: "a", path: ["soleLeft"] },
          { type: "site", performer: "a", path: ["soleRight"] },
        ],
      });
      if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
      const start = readPerformance(prepared.value, 0).performers[0]!.frames;
      const end = readPerformance(prepared.value, 0.9).performers[0]!.frames;
      const at = (frames: typeof start, name: string) =>
        frames.find((row) => row.type === "site" && row.path[0] === name)!.world.translation;
      const moved = at(end, side === "left" ? "soleLeft" : "soleRight");
      const planted = at(start, side === "left" ? "soleRight" : "soleLeft");
      const sign = side === "left" ? -1 : 1;
      assert.ok((moved.x - planted.x) * sign > 0.1, `${side}: ${moved.x} vs ${planted.x}`);
      assert.ok(moved.z < planted.z - 0.05, `${side}: ${moved.z} vs ${planted.z}`);
    }
  });

  test("toward travels straight to a world frame with explicit step dimensions", () => {
    const target = world({ x: 0, y: 0, z: 1.2 });
    const operation = Step.toward<"walk" | "start" | "end">({
      target,
      start: "start",
      end: "end",
    });
    const performance = admit(operation, [
      { name: "walk", length: { type: "operation", operation }, fixed: true, event: false },
    ]);
    const prepared = motionSession().motion.prepare(performance);
    if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
    assert.equal(prepared.value.actions[0]?.exitBase, "standing");
    assert.ok(prepared.value.footfalls.length > 0);
    const end = readPerformance(prepared.value, prepared.value.interval.end).performers[0]!.root.position;
    assert.ok(AutoMovieGeometryVector3.horizontalDistance(end, target.transform.position) <= 0.05);
  });

  test("climb, climbing, prepareWalk, approach, follow, lunge, capture, shuffle, locomote, slip and board declare valid operations", () => {
    const climb = Step.climb<"ascend" | "arrived" | "end">({
      count: 4,
      riser: 0.17,
      tread: 0.28,
      direction: "up",
      pattern: "stepOverStep",
      lead: "left",
      steps: { period: 0.6, swing: 0.4, settle: 0.3, clearance: 0.03, edge: 0.02 },
      end: "arrived",
    });
    assert.equal(climb.type, "stepClimb");
    assert.deepEqual(Step.climbing(climb, { end: "arrived" }), {
      type: "operation",
      operation: climb,
      end: "arrived",
    });
    admit(climb, [
      { name: "ascend", length: Step.climbing(climb, { end: "arrived" }), fixed: true },
      { name: "arrived", length: Step.climbing(climb, { start: "arrived" }), fixed: true },
    ]);

    const walk = Step.prepareWalk({ to: { x: 0, y: 0, z: 1.2 }, face: 90, pace: "slow" });
    assert.equal(walk.operation.type, "travel");
    assert.deepEqual(walk.operation.props.pace, { speed: 0.82, hipHeight: 0.93 });
    const run = Step.prepareWalk({ to: { x: 0, y: 0, z: 5 }, pace: "run" });
    assert.deepEqual(run.operation.props.pace, { froude: 1.3, duty: 0.35 });
    assert.deepEqual(walk.operation.props.arrivalFacing, { type: "yaw", yaw: 90 });
    admit(walk.operation, walk.clock.phases);

    const approached = Step.approach({
      target: { kind: "point", at: { x: 0, y: 0.9, z: 2 }, frame: "world" },
      at: 0.5,
      pace: "normal",
    });
    assert.equal(approached.operation.type, "travel");
    assert.equal(approached.operation.props.gap?.distance, 0.5);
    admit(approached.operation, approached.clock.phases);

    const follow = Step.follow<"walk" | "start" | "end">({
      partner: "b",
      anchor: "walkB",
      start: "start",
      end: "end",
    });
    assert.equal(follow.type, "stepLocomote");
    assert.deepEqual(follow.props.entrain, { partner: "b", anchor: "walkB" });
    admit(follow, [{ name: "walk", length: 2, fixed: true }], { asBase: false });

    const lunge = Step.lunge<"lunge" | "back" | "start" | "end">({
      side: "left",
      travel: 0.3,
      start: "start",
      time: "lunge",
      back: "back",
    });
    assert.equal(lunge.type, "stepLunge");
    admit(lunge, [
      { name: "lunge", length: 0.5, fixed: true },
      { name: "back", length: 0.5, fixed: true },
    ], { asBase: false });

    const capture = Step.capture<"disturbed" | "end">({
      impulse: { x: 0, y: 0, z: 5 },
      time: "disturbed",
      end: "end",
    });
    assert.equal(capture.type, "answerForce");
    assert.equal(capture.props.outcome, "resist");
    admit(capture, [{ name: "disturbed", length: 1, fixed: true }], { asBase: false });

    const shuffle = Step.shuffle<"leadStart" | "step" | "start" | "end">({
      travel: { x: 0.5, y: 0, z: 0 },
      first: "left",
      start: "start",
      end: "step",
      follow: { type: "step", start: "step", end: "end" },
    });
    assert.equal(shuffle.type, "stepShuffle");
    admit(shuffle, [
      { name: "leadStart", length: 0.4, fixed: true },
      { name: "step", length: 0.4, fixed: true },
    ], { asBase: false });

    const locomoted = Step.prepareLocomote({ mode: "walk", cycles: 2 });
    assert.equal(locomoted.operation.type, "stepLocomote");
    assert.deepEqual(Step.measureLocomote(locomoted.operation), { type: "operation", operation: locomoted.operation });
    admit(locomoted.operation, locomoted.clock.phases);

    const slip = Step.slip<"slide" | "start" | "end">({
      plane: {
        position: { x: 0, y: 0, z: 0 },
        rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(12),
      },
      friction: 0.1,
      start: "start",
      end: "end",
    });
    assert.equal(slip.type, "glide");
    admit(slip, [{ name: "slide", length: 1, fixed: true }]);

    const board = Step.board<"step" | "boarded" | "start" | "end">({
      lead: "left",
      start: "start",
      time: "step",
      end: "end",
      onto: {
        left: { type: "site", entity: "deck", site: "left" },
        right: { type: "site", entity: "deck", site: "right" },
      },
    });
    assert.equal(board.type, "board");
    admit(board, [
      { name: "step", length: 0.4, fixed: true },
      { name: "boarded", length: 0.4, fixed: true },
    ]);
  });
});

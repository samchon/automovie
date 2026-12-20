import { AutoMovieGeometryBoneIndex, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { humanFixtureBody } from "../../../../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../../../../internal/test/motions/motionActionContext";
import { requireMotionValue } from "../../../../internal/test/motions/requireMotionValue";
import {
  AutoMovieMotionCompiler,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanWarp,
} from "../../../../index";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;

type Instant = "start" | "travel" | "land" | "end";

function world(position: IAutoMovieVector3): IAutoMovieMotionFrameTarget {
  return {
    type: "world",
    transform: {
      position,
      rotation: IDENTITY,
    },
  };
}

let context: IAutoMovieMotionHumanActionContext;

beforeAll(async (): Promise<void> => {
  context = motionActionContext(await humanFixtureBody("m-average"), {});
});

/** Compile one declared warp as the base of a one-second action. */
function compileDeclared(
  operation: "warpRoot" | "warpEffector",
  operand: IAutoMovieMotionHumanOperand<Instant>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  return AutoMovieMotionCompiler.human<"travel" | "land">({
    type: "human",
    timing: AutoMovieMotionHumanPhases.sequenceResult({
      phases: [
        { name: "travel", length: 0.5, fixed: true },
        { name: "land", length: 0.5, fixed: true },
      ],
    }),
    base: { type: "input", operation, index: 0 },
    parts: [],
    policy: {},
  })(context, { operands: [operand] });
}

function refusal(result: IAutoMovieResult<unknown, IAutoMovieMotionError, unknown>): IAutoMovieMotionError {
  assert.ok(!result.success);
  const finding: IAutoMovieMotionError | undefined = result.errors[0];
  assert.ok(finding !== undefined);
  return finding;
}

function readPosture(
  motion: IAutoMovieMotionHumanPrepared,
  seconds: number,
): IAutoMovieMotionHumanPosture {
  return AutoMovieMotionHumanEvaluator.prepareRead(context.body, motion)(
    seconds,
    [],
    undefined,
    context.entry.posture,
  );
}

describe("AutoMovieMotionHumanWarp", () => {
  test("root declares a warp that lands the root on its target at the landing instant, by displacement or skew, and holds it", () => {
    const target = AutoMovieGeometryVector3.add(context.entry.posture.root, { x: 0.25, y: 0, z: 0 });
    const declared = AutoMovieMotionHumanWarp.root<Instant>({
      target: world(target),
      start: "start",
      time: "land",
    });
    assert.equal(declared.type, "warpRoot");
    const motion = requireMotionValue(compileDeclared("warpRoot", declared));
    assert.ok(AutoMovieGeometryVector3.distance(readPosture(motion, 0).root, context.entry.posture.root) < 1e-6);
    assert.ok(AutoMovieGeometryVector3.distance(readPosture(motion, 0.5).root, target) < 1e-3);
    assert.ok(AutoMovieGeometryVector3.distance(readPosture(motion, 1).root, target) < 1e-3);
    // Halfway through the window the root is strictly between entry and target.
    const halfway: number = readPosture(motion, 0.25).root.x - context.entry.posture.root.x;
    assert.ok(halfway > 0 && halfway < 0.25);
    const skew = requireMotionValue(compileDeclared("warpRoot", AutoMovieMotionHumanWarp.root<Instant>({
      target: world(target),
      start: "start",
      time: "land",
      mode: "skew",
    })));
    assert.ok(AutoMovieGeometryVector3.distance(readPosture(skew, 0.5).root, target) < 1e-3);
    const again = requireMotionValue(compileDeclared("warpRoot", declared));
    assert.deepEqual(readPosture(again, 0.25), readPosture(motion, 0.25));
  });

  test("root's mask weighs the axes: a zero translation mask leaves the root where it entered", () => {
    const target = AutoMovieGeometryVector3.add(context.entry.posture.root, { x: 0.25, y: 0, z: 0 });
    const masked = requireMotionValue(compileDeclared("warpRoot", AutoMovieMotionHumanWarp.root<Instant>({
      target: world(target),
      start: "start",
      time: "land",
      mask: { translation: { x: 0, y: 0, z: 0 } },
    })));
    assert.ok(AutoMovieGeometryVector3.distance(readPosture(masked, 0.5).root, context.entry.posture.root) < 1e-6);
  });

  test("root is refused through the compiler for a landing before the window opens and a mask weight outside 0 to 1", () => {
    const target = AutoMovieGeometryVector3.add(context.entry.posture.root, { x: 0.25, y: 0, z: 0 });
    const window = refusal(compileDeclared("warpRoot", AutoMovieMotionHumanWarp.root<Instant>({
      target: world(target),
      start: "travel",
      time: "start",
    })));
    // The compiler addresses a declared input by its operand.
    assert.equal(window.path, "operands[0].props.time");
    const mask = refusal(compileDeclared("warpRoot", AutoMovieMotionHumanWarp.root<Instant>({
      target: world(target),
      start: "start",
      time: "land",
      mask: { translation: { x: 1.5, y: 0, z: 0 } },
    })));
    assert.equal(mask.path, "operands[0].props.mask.translation.x");
  });

  test("effector declares a warp that brings the wrist onto its target at the landing instant in the world or root frame", () => {
    const display = AutoMovieMotionHumanPosture.prepareDisplay(context.body);
    const wristOf = (posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 =>
      context.body.poseResolution.resolveMap(display(posture))[AutoMovieGeometryBoneIndex.rightHand]!.worldPosition;
    const target = AutoMovieGeometryVector3.add(wristOf(context.entry.posture), { x: 0.08, y: 0.04, z: 0.06 });
    const declared = AutoMovieMotionHumanWarp.effector<Instant>({
      effector: { type: "hand", side: "right", surface: "wrist" },
      target: world(target),
      start: "start",
      time: "land",
    });
    assert.equal(declared.type, "warpEffector");
    const motion = requireMotionValue(compileDeclared("warpEffector", declared));
    assert.ok(AutoMovieGeometryVector3.distance(wristOf(readPosture(motion, 0.5)), target) < 1e-3);
    // The other wrist keeps its entry place.
    const leftOf = (posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 =>
      context.body.poseResolution.resolveMap(display(posture))[AutoMovieGeometryBoneIndex.leftHand]!.worldPosition;
    assert.ok(AutoMovieGeometryVector3.distance(leftOf(readPosture(motion, 0.5)), leftOf(context.entry.posture)) < 1e-3);
    const skewed = requireMotionValue(compileDeclared("warpEffector", AutoMovieMotionHumanWarp.effector<Instant>({
      effector: { type: "hand", side: "right", surface: "wrist" },
      target: world(target),
      start: "start",
      time: "land",
      mode: "skew",
      frame: "root",
    })));
    assert.ok(AutoMovieGeometryVector3.distance(wristOf(readPosture(skewed, 0.5)), target) < 1e-3);
  });

  test("effector is refused through the compiler for an effector that is no hand or foot", () => {
    const finding = refusal(compileDeclared("warpEffector", AutoMovieMotionHumanWarp.effector<Instant>({
      effector: { type: "head" },
      target: world({ x: 0, y: 1.6, z: 0.3 }),
      start: "start",
      time: "land",
    })));
    assert.equal(finding.path, "operands[0].props.effector");
  });
});

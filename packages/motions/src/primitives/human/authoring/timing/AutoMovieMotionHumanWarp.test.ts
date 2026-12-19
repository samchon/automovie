import { AutoMovieCoreBoneIndex, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { humanFixtureBody } from "../../../../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../../../../internal/test/motions/motionActionContext";
import { readMotionFinding } from "../../../../internal/test/motions/readMotionFinding";
import { requireMotionValue } from "../../../../internal/test/motions/requireMotionValue";
import {
  AutoMovieMotionCompiler,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanWarp,
} from "../../../../index";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;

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

function timingPhases() {
  return AutoMovieMotionHumanPhases.sequenceResult(context, {
    phases: [
      { name: "travel", length: 0.5, fixed: true },
      { name: "land", length: 0.5, fixed: true },
    ],
  });
}

function compilePart(part: IAutoMovieMotionHumanPreparedPart): IAutoMovieMotionHumanPrepared {
  const prepare = AutoMovieMotionCompiler.human<"travel" | "land">({
    type: "human",
    timing: {
      type: "sequence",
      props: {
        phases: [
          { name: "travel", length: 0.5, fixed: true },
          { name: "land", length: 0.5, fixed: true },
        ],
      },
    },
    base: { type: "prepared", index: 0 },
    parts: [],
    policy: {},
  });
  return requireMotionValue(prepare(context, { parts: [part] }));
}

function compileDeclared(
  operation: "warpRoot" | "warpEffector",
  operand: IAutoMovieMotionHumanOperand<"start" | "travel" | "land" | "end">,
): IAutoMovieMotionHumanPrepared {
  const prepare = AutoMovieMotionCompiler.human<"start" | "travel" | "land" | "end">({
    type: "human",
    timing: {
      type: "sequence",
      props: {
        phases: [
          { name: "travel", length: 0.5, fixed: true },
          { name: "land", length: 0.5, fixed: true },
        ],
      },
    },
    base: { type: "input", operation, index: 0 },
    parts: [],
    policy: {},
  });
  return requireMotionValue(prepare(context, { operands: [operand] }));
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
  test("declares and prepares a root warp that lands the root on its target over the window", () => {
    const phases = requireMotionValue(timingPhases());
    const target = AutoMovieCoreVector3.add(
      context.entry.posture.root,
      { x: 0.25, y: 0, z: 0 },
    );
    const declared = AutoMovieMotionHumanWarp.root<"start" | "travel" | "land" | "end">({
      target: world(target),
      start: "start",
      time: "land",
    });
    const motion = compileDeclared("warpRoot", declared);
    const read = (seconds: number) => readPosture(motion, seconds);
    const before = read(0).root;
    const landed = read(0.5).root;
    const after = read(1).root;
    assert.ok(AutoMovieCoreVector3.distance(before, context.entry.posture.root) < 1e-6);
    assert.ok(AutoMovieCoreVector3.distance(landed, target) < 1e-3, `${JSON.stringify(landed)}`);
    assert.ok(AutoMovieCoreVector3.distance(after, target) < 1e-3);
    const direct = requireMotionValue(
      AutoMovieMotionHumanWarp.root(context, {
        phases,
        target: world(target),
        start: "start",
        time: "land",
        mode: "skew",
      }),
    );
    const skew = compilePart(direct);
    assert.ok(AutoMovieCoreVector3.distance(readPosture(skew, 0.5).root, target) < 1e-3);
    const masked = requireMotionValue(
      AutoMovieMotionHumanWarp.root(context, {
        phases,
        target: world(target),
        start: "start",
        time: "land",
          mask: { translation: { x: 0, y: 0, z: 0 } },
      }),
    );
    assert.ok(AutoMovieCoreVector3.distance(readPosture(compilePart(masked), 0.5).root, context.entry.posture.root) < 1e-6);
    const invalidWindow = AutoMovieMotionHumanWarp.root(context, {
      phases,
      target: world(target),
      start: "travel",
      time: "start",
    });
    assert.ok(!invalidWindow.success);
    assert.equal(readMotionFinding(invalidWindow).path, "warpRoot.props.time");
    assert.equal(invalidWindow.value, null);
    const invalidMask = AutoMovieMotionHumanWarp.root(context, {
      phases,
      target: world(target),
      start: "start",
      time: "land",
      mask: { translation: { x: 1.5, y: 0, z: 0 } },
    });
    assert.ok(!invalidMask.success);
    assert.equal(readMotionFinding(invalidMask).path, "warpRoot.props.mask.translation.x");
  });

  test("declares and prepares an effector warp that brings the wrist path onto its target", () => {
    const phases = requireMotionValue(timingPhases());
    const display = AutoMovieMotionHumanPosture.prepareDisplay(context.body);
    const entry = display(context.entry.posture);
    const wrist = context.body.poseResolution.resolveMap(entry)[AutoMovieCoreBoneIndex.rightHand]!
      .worldPosition;
    const target = AutoMovieCoreVector3.add(wrist, { x: 0.08, y: 0.04, z: 0.06 });
    const declared = AutoMovieMotionHumanWarp.effector<"start" | "travel" | "land" | "end">({
      effector: { type: "hand", side: "right", surface: "wrist" },
      target: world(target),
      start: "start",
      time: "land",
    });
    const motion = compileDeclared("warpEffector", declared);
    const posture = readPosture(motion, 0.5);
    const bones = context.body.poseResolution.resolveMap(display(posture));
    const reached = bones[AutoMovieCoreBoneIndex.rightHand]!.worldPosition;
    assert.ok(AutoMovieCoreVector3.distance(reached, target) < 1e-3, `${JSON.stringify(reached)}`);
    const direct = requireMotionValue(
      AutoMovieMotionHumanWarp.effector(context, {
        phases,
        effector: { type: "hand", side: "right", surface: "wrist" },
        target: world(target),
        start: "start",
        time: "land",
        mode: "skew",
        frame: "root",
      }),
    );
    const directMotion = compilePart(direct);
    const directPosture = readPosture(directMotion, 0.5);
    const directBones = context.body.poseResolution.resolveMap(display(directPosture));
    assert.ok(
      AutoMovieCoreVector3.distance(
        directBones[AutoMovieCoreBoneIndex.rightHand]!.worldPosition,
        target,
      ) < 1e-3,
    );
    const again = compilePart(requireMotionValue(
      AutoMovieMotionHumanWarp.effector(context, {
        phases,
        effector: { type: "hand", side: "right", surface: "wrist" },
        target: world(target),
        start: "start",
        time: "land",
      }),
    ));
    assert.ok(
      AutoMovieCoreVector3.distance(
        context.body.poseResolution.resolveMap(display(readPosture(again, 0.5)))[
          AutoMovieCoreBoneIndex.rightHand
        ]!.worldPosition,
        target,
      ) < 1e-3,
    );
    const invalidEffector = AutoMovieMotionHumanWarp.effector(context, {
      phases,
      effector: { type: "head" },
      target: world(target),
      start: "start",
      time: "land",
    });
    assert.ok(!invalidEffector.success);
    assert.equal(readMotionFinding(invalidEffector).path, "warpEffector.props.effector");
    assert.equal(invalidEffector.value, null);
  });
});

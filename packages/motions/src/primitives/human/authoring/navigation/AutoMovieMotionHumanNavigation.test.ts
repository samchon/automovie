import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometrySpace,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanWalkableFloor,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { AutoMovieMotionCompiler } from "../../../../compiler/AutoMovieMotionCompiler";
import { evaluatorPrepareRead } from "../../../../internal/evaluator/evaluatorPrepareRead";
import { humanFixtureBody } from "../../../../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../../../../internal/test/motions/motionActionContext";
import { requireMotionValue } from "../../../../internal/test/motions/requireMotionValue";
import { AutoMovieMotionHumanFrame } from "../../../../index";
import { AutoMovieMotionHumanPosture } from "../../posture/AutoMovieMotionHumanPosture";
import { AutoMovieMotionHumanNavigation } from "./AutoMovieMotionHumanNavigation";

function sampleInputs(
  context: IAutoMovieMotionHumanActionContext,
  motion: IAutoMovieMotionHumanPrepared,
  time: number,
) {
  return motion.inputs.map(({ target }) =>
    requireMotionValue(
      AutoMovieMotionHumanFrame.prepareSample(context, { target })(time),
    ),
  );
}

function floor(): IAutoMovieMotionHumanWalkableFloor {
  const corners = (
    x: readonly [number, number],
    z: readonly [number, number],
  ): IAutoMovieVector3[] => [
    { x: x[0], y: 0, z: z[0] },
    { x: x[1], y: 0, z: z[0] },
    { x: x[1], y: 0, z: z[1] },
    { x: x[0], y: 0, z: z[1] },
  ];
  return {
    area: {
      outer: AutoMovieGeometrySpace.footprintRing(corners([-2, 2], [-1, 5])),
      holes: [],
    },
    obstacles: [{ footprint: corners([-0.5, 0.5], [1.5, 2.5]), top: 1 }],
  };
}

function assertMotionLaws(
  body: IAutoMovieMotionHumanBody,
  context: IAutoMovieMotionHumanActionContext,
  motion: IAutoMovieMotionHumanPrepared,
  repeat: IAutoMovieMotionHumanPrepared,
): void {
  assert.ok(Math.abs(repeat.end - motion.end) <= 1e-9);
  assert.deepEqual(
    repeat.events.map(({ name }) => name),
    motion.events.map(({ name }) => name),
  );
  assert.equal(repeat.inputs.length, motion.inputs.length);
  assert.deepEqual(
    repeat.inputs.map(({ name }) => name),
    motion.inputs.map(({ name }) => name),
  );
  assert.equal(repeat.contacts.length, motion.contacts.length);
  const first = evaluatorPrepareRead(body, motion);
  const second = evaluatorPrepareRead(body, repeat);
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const step: number = motion.end / 8;
  let previous: IAutoMovieVector3 | undefined;
  for (let i: number = 0; i <= 8; ++i) {
    const time: number = (i / 8) * motion.end;
    const inputs = sampleInputs(context, motion, time);
    const a = first(time, inputs, undefined, context.entry.posture);
    const b = second(time, inputs, undefined, context.entry.posture);
    assert.ok(AutoMovieGeometryVector3.distance(a.root, b.root) <= 1e-9);
    for (const value of [
      a.root.x,
      a.root.y,
      a.root.z,
      a.yaw,
      a.pitch,
      a.roll,
    ])
      assert.ok(Number.isFinite(value));
    const pose = display(a);
    const projected = body.projection(pose);
    for (const [index, joint] of pose.joints.entries()) {
      const clamped = projected.joints[index];
      assert.ok(clamped !== undefined);
      for (const axis of ["flexion", "abduction", "twist"] as const)
        assert.ok(
          Math.abs((joint[axis] ?? 0) - (clamped[axis] ?? 0)) <=
            AutoMovieCoreFilmTolerance.RANGE,
        );
    }
    if (previous !== undefined)
      assert.ok(
        AutoMovieGeometryVector3.distance(a.root, previous) <=
          body.measure.stature * 4 * step,
      );
    previous = a.root;
  }
}

describe("AutoMovieMotionHumanNavigation.walkPath in travel", () => {
  let body: IAutoMovieMotionHumanBody;
  let context: IAutoMovieMotionHumanActionContext;

  beforeAll(async () => {
    body = await humanFixtureBody("m-average");
    context = motionActionContext(body, {});
  });

  function travel(to: IAutoMovieVector3): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const route = AutoMovieMotionHumanNavigation.walkPath({ floor: floor(), to });
    const phases: IAutoMovieMotionHumanPhases.ISequence<"walk"> = {
      phases: [{ name: "walk", length: 8, fixed: true }],
    };
    const prepare = AutoMovieMotionCompiler.human<"walk">({
      type: "human",
      timing: { type: "input" },
      base: { type: "input", operation: "travel", index: 0 },
      parts: [],
      policy: {},
    });
    const run = () =>
      prepare(context, {
        timing: phases,
        operands: [{
          type: "travel",
          props: {
            ...route,
            start: "start",
            end: "end",
          },
        }],
      });
    const first = run();
    if (!first.success || first.value === null) return first;
    assertMotionLaws(context.body, context, first.value, requireMotionValue(run()));
    return first;
  }

  test("walkPath reaches the destination around a solid on the walkable floor", () => {
    const target: IAutoMovieVector3 = { x: 0, y: 0, z: 4 };
    const motion = requireMotionValue(travel(target));
    const read = evaluatorPrepareRead(body, motion);
    const pose = (t: number): IAutoMovieMotionHumanPosture =>
      read(t, sampleInputs(context, motion, t), undefined, context.entry.posture);
    const hips = (t: number): IAutoMovieVector3 => {
      const bones = body.poseResolution.resolveMap(
        AutoMovieMotionHumanPosture.prepareDisplay(body)(pose(t)),
      );
      return bones[AutoMovieGeometryBoneIndex.hips]!.worldPosition;
    };
    const arrived = hips(motion.end);
    assert.ok(
      AutoMovieGeometryVector3.horizontalDistance(arrived, target) <= 0.05,
      `${arrived.x}, ${arrived.z}`,
    );
    for (let i: number = 0; i <= 64; ++i) {
      const point = hips((i / 64) * motion.end);
      assert.ok(
        !(Math.abs(point.x) < 0.45 && point.z > 1.55 && point.z < 2.45),
        `${i}: (${point.x}, ${point.z}) entered the solid`,
      );
    }
    assert.equal(motion.end, 8);
  });

  test("a destination outside the walkable floor is refused with its reason", () => {
    const refused = travel({ x: 0, y: 0, z: 8 });
    assert.ok(!refused.success);
    assert.ok(refused.errors.length > 0);
    assert.ok(refused.errors[0]!.reason.length > 0);
  });
});

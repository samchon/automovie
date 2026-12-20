import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import { AutoMovieArchetypeBench } from "@automovie/archetypes";

import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { AutoMovieMotionCompiler } from "../../../../compiler/AutoMovieMotionCompiler";
import { evaluatorPrepareRead } from "../../../../internal/evaluator/evaluatorPrepareRead";
import { requireArchetypeFixture } from "../../../../internal/test/requireArchetypeFixture";
import { humanFixtureBody } from "../../../../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../../../../internal/test/motions/motionActionContext";
import { requireMotionValue } from "../../../../internal/test/motions/requireMotionValue";
import { AutoMovieMotionHumanFrame } from "../../../../index";
import { AutoMovieMotionHumanPosture } from "../../posture/AutoMovieMotionHumanPosture";
import { AutoMovieMotionHumanObject } from "../../perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanCrossing } from "./AutoMovieMotionHumanCrossing";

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

function compileTimed<Name extends string>(
  context: IAutoMovieMotionHumanActionContext,
  timed: {
    clock: IAutoMovieMotionHumanPhases.ISequence<Name>;
    operation: IAutoMovieMotionHumanOperand<Name | "start" | "end">;
  },
): IAutoMovieResult<
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPrepared | null
> {
  const prepare = AutoMovieMotionCompiler.human<Name>({
    type: "human",
    timing: { type: "input" },
    base: { type: "input", operation: timed.operation.type, index: 0 },
    parts: [],
    policy: {},
  });
  const run = () =>
    prepare(context, { timing: timed.clock, operands: [timed.operation] });
  const first = run();
  if (!first.success || first.value === null) return first;
  assertMotionLaws(context.body, context, first.value, requireMotionValue(run()));
  return first;
}

describe("AutoMovieMotionHumanCrossing.prepareVault in a composition", () => {
  let body: IAutoMovieMotionHumanBody;
  let bench: IAutoMovieMotionHumanProp;
  let context: IAutoMovieMotionHumanActionContext;

  beforeAll(async () => {
    body = await humanFixtureBody("m-average");
    bench = AutoMovieMotionHumanObject.prop(
      "bench",
      requireArchetypeFixture(AutoMovieArchetypeBench.create({})),
      { at: { x: 0, y: 0, z: 0.6 }, yaw: 90, fixed: true },
    );
    context = motionActionContext(body, {}, { props: [bench] });
  });

  // Mark the first and third quarters of the bench and land one foot beyond it.
  for (const hand of ["left", "right"] as const) {
    test(`prepareVault plants the ${hand} palm and opposite foot to land beyond the top`, () => {
      const timed = AutoMovieMotionHumanCrossing.prepareVault({
        kind: "vault",
        over: { prop: "bench", point: "surface" },
        palmDepth: 1 / 4, footDepth: 3 / 4, spread: 1 / 2, clearance: 1,
        landing: { trunk: { pitch: 0 } },
        hand,
      });
      const motion = requireMotionValue(compileTimed(context, timed));
      assert.equal(motion.ends?.kind, "standing");
      const names = motion.events.map(({ name }) => name);
      for (const event of ["palmBearing", "stepBearing", "throughLanded"]) {
        assert.ok(names.includes(event), `${hand}: ${names.join()}`);
      }
      const bearing = hand === "left" ? "leftHand" : "rightHand";
      const step = hand === "left" ? "rightFoot" : "leftFoot";
      assert.ok(motion.contacts.some(({ part, kind }) => part === bearing && kind === "bear"));
      assert.ok(motion.contacts.some(({ part, kind }) => part === step && kind === "bear"));
    });
  }

  test("prepareVault refuses a missing top prop", () => {
    const timed = AutoMovieMotionHumanCrossing.prepareVault({
      kind: "vault",
      over: { prop: "bench", point: "surface" },
      palmDepth: 1 / 4, footDepth: 3 / 4, spread: 1 / 2, clearance: 1,
      landing: { trunk: { pitch: 0 } },
      hand: "left",
    });
    const refused = compileTimed(motionActionContext(body, {}), timed);
    assert.ok(!refused.success);
    assert.ok(!refused.success && refused.errors[0]!.reason.length > 0);
  });
});

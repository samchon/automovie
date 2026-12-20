import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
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
import { AutoMovieMotionHumanBearing } from "./AutoMovieMotionHumanBearing";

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

const identity = { x: 0, y: 0, z: 0, w: 1 } as const;
const world = (position: IAutoMovieVector3) => ({
  type: "world" as const,
  transform: { position, rotation: identity },
});

function compileOperand<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  operation: IAutoMovieMotionHumanOperand<Instant | "start" | "end">,
  phases: readonly IAutoMovieMotionHumanPhases.IPhase<Instant>[],
): IAutoMovieResult<
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPrepared | null
> {
  const prepare = AutoMovieMotionCompiler.human<Instant>({
    type: "human",
    timing: {
      type: "input",
    },
    base: { type: "input", operation: operation.type, index: 0 },
    parts: [],
    policy: {},
  });
  const run = () =>
    prepare(context, {
      timing: { phases } as IAutoMovieMotionHumanPhases.ISequence<Instant>,
      operands: [operation],
    });
  const first = run();
  if (!first.success || first.value === null) return first;
  assertMotionLaws(context.body, context, first.value, requireMotionValue(run()));
  return first;
}

describe("AutoMovieMotionHumanBearing declarations in a composition", () => {
  let body: IAutoMovieMotionHumanBody;
  let context: IAutoMovieMotionHumanActionContext;

  beforeAll(async () => {
    body = await humanFixtureBody("m-average");
    context = motionActionContext(body, {});
  });

  test("bear puts a hand on a surface with its authored shape and load options", () => {
    const target = world({
      x: -body.measure.shoulderHalfWidth,
      y: body.measure.shoulderHeight,
      z: 0.35,
    });
    const motion = requireMotionValue(
      compileOperand(
        context,
        AutoMovieMotionHumanBearing.bear({
          effector: { type: "hand", side: "right" },
          target,
          start: "bear",
          shape: "flat",
        }),
        [
          { name: "reach", length: 0.5, fixed: true, event: false },
          { name: "bear", length: 1, fixed: true },
        ],
      ),
    );
    const contact = motion.contacts.find(({ part }) => part === "rightHand");
    assert.ok(contact !== undefined);
    assert.equal(contact.kind, "bear");
    assert.ok(contact.end > contact.start);
    assert.ok(contact.start > 0);

    const wrong = compileOperand(
      context,
      AutoMovieMotionHumanBearing.bear({
        effector: { type: "foot", side: "right" },
        target: world({ x: -0.1, y: 0, z: 0.1 }),
        start: "start",
        shape: "flat",
      }),
      [{ name: "hold", length: 1, fixed: true }],
    );
    assert.ok(!wrong.success);
    assert.equal(wrong.errors[0]!.kind, "parameter");
    assert.equal(wrong.errors[0]!.axis, "shape");

    const far = compileOperand(
      context,
      AutoMovieMotionHumanBearing.bear({
        effector: { type: "hand", side: "right" },
        target: world({ x: -2, y: 2, z: 2 }),
        start: "start",
      }),
      [{ name: "hold", length: 1, fixed: true }],
    );
    assert.ok(!far.success);
    assert.ok(far.errors[0]!.reason.length > 0);
  });

  test("compress yields the chest over its window and refuses invalid depths", () => {
    const motion = requireMotionValue(
      compileOperand(
        context,
        AutoMovieMotionHumanBearing.compress({
          site: { type: "site", site: "sternum" },
          by: world({ x: 0, y: body.measure.shoulderHeight, z: 0.2 }),
          depth: 0.02,
          start: "start",
          end: "end",
        }),
        [{ name: "press", length: 1, fixed: true }],
      ),
    );
    assert.ok(motion.tracks.some((track) => track.type === "compression"));

    const zero = compileOperand(
      context,
      AutoMovieMotionHumanBearing.compress({
        site: { type: "site", site: "sternum" },
        by: world({ x: 0, y: body.measure.shoulderHeight, z: 0.2 }),
        depth: 0,
        start: "start",
        end: "end",
      }),
      [{ name: "press", length: 1, fixed: true }],
    );
    assert.ok(!zero.success);
    assert.equal(zero.errors[0]!.kind, "parameter");
    assert.equal(zero.errors[0]!.axis, "depth");

    const deep = compileOperand(
      context,
      AutoMovieMotionHumanBearing.compress({
        site: { type: "site", site: "sternum" },
        by: world({ x: 0, y: body.measure.shoulderHeight, z: 0.2 }),
        depth: 0.5,
        start: "start",
        end: "end",
      }),
      [{ name: "press", length: 1, fixed: true }],
    );
    assert.ok(!deep.success);
    assert.equal(deep.errors[0]!.kind, "reach");
    assert.equal(deep.errors[0]!.axis, "depth");
  });

  test("couple declares a bearer role holding a borne body on its key", () => {
    const partner = motionActionContext(body, {}, { subject: "b" });
    const both = motionActionContext(body, {}, {
      partners: [{
        subject: "b",
        body,
        plan: {
          end: 1,
          events: [],
          contacts: [],
          posture: () => partner.entry.posture,
        },
      }],
    });
    const phase = [{ name: "hold", length: 1, fixed: true }] as const;
    const motion = requireMotionValue(
      compileOperand(
        both,
        AutoMovieMotionHumanBearing.couple({
          role: "bearer",
          partners: { bearer: "a", borne: "b" },
          key: {
            rests: "seat",
            on: "thighFrontLeft",
            turn: 0,
            pitch: 0,
            legs: [90, 90, 0],
            clings: [null, null],
            holds: [null, null],
          },
          start: "start",
          end: "end",
        }),
        phase,
      ),
    );
    assert.ok(motion.contacts.length > 0);
  });
});

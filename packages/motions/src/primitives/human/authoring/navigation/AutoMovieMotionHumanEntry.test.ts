import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPart,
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
import { AutoMovieMotionHumanBase } from "../locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanEntry } from "./AutoMovieMotionHumanEntry";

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

type EntryBase = IAutoMovieMotionHumanPart;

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

function compileEntry(
  context: IAutoMovieMotionHumanActionContext,
  require: IAutoMovieMotionHumanBase.IEntryRequirement,
): IAutoMovieResult<
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPrepared | null
> {
  const prepare = AutoMovieMotionCompiler.human<string>({
    type: "human",
    timing: {
      type: "sequence",
      props: { phases: [{ name: "hold", length: 0.5, fixed: true }] },
    },
    base: AutoMovieMotionHumanBase.entered({ require }) as EntryBase,
    parts: [],
    policy: {},
  });
  const run = () => prepare(context);
  const first = run();
  if (!first.success || first.value === null) return first;
  assertMotionLaws(context.body, context, first.value, requireMotionValue(run()));
  return first;
}

describe("AutoMovieMotionHumanEntry requirements in an entered base", () => {
  let body: IAutoMovieMotionHumanBody;
  let standing: IAutoMovieMotionHumanActionContext;

  beforeAll(async () => {
    body = await humanFixtureBody("m-average");
    standing = motionActionContext(body, {});
  });

  test("base admits a listed standing entry and refuses another base with its value", () => {
    requireMotionValue(compileEntry(standing, AutoMovieMotionHumanEntry.base(["standing", "seated"])));
    const refused = compileEntry(standing, AutoMovieMotionHumanEntry.base(["seated"]));
    assert.ok(!refused.success);
    assert.equal(refused.errors[0]!.kind, "base");
    assert.equal(refused.errors[0]!.axis, "base");
    assert.equal(refused.errors[0]!.value, "standing");
  });

  test("planted checks the selected feet and defaults to both feet", () => {
    requireMotionValue(compileEntry(standing, AutoMovieMotionHumanEntry.planted()));
    const raised: IAutoMovieMotionHumanActionContext = {
      ...standing,
      entry: {
        ...standing.entry,
        feet: {
          ...standing.entry.feet,
          right: { ...standing.entry.feet.right, planted: false },
        },
      },
    };
    requireMotionValue(compileEntry(raised, AutoMovieMotionHumanEntry.planted(["left"])));
    const refused = compileEntry(raised, AutoMovieMotionHumanEntry.planted());
    assert.ok(!refused.success);
    assert.equal(refused.errors[0]!.kind, "base");
    assert.equal(refused.errors[0]!.axis, "base");
    assert.deepEqual(refused.errors[0]!.value, ["right"]);
  });

  test("held accepts the named prop in the selected hand and refuses an absent or wrong hand", () => {
    const holding = motionActionContext(body, {}, { holds: { left: "cup" } });
    requireMotionValue(compileEntry(holding, AutoMovieMotionHumanEntry.held({ prop: "cup" })));
    requireMotionValue(
      compileEntry(holding, AutoMovieMotionHumanEntry.held({ prop: "cup", side: "left" })),
    );
    const wrongSide = compileEntry(holding, AutoMovieMotionHumanEntry.held({ prop: "cup", side: "right" }));
    assert.ok(!wrongSide.success);
    assert.equal(wrongSide.errors[0]!.kind, "affordance");
    assert.equal(wrongSide.errors[0]!.axis, "require.held[0].prop");
    assert.equal(wrongSide.errors[0]!.value, "cup");
    const absent = compileEntry(standing, AutoMovieMotionHumanEntry.held({ prop: "cup" }));
    assert.ok(!absent.success);
    assert.equal(absent.errors[0]!.kind, "affordance");
    assert.equal(absent.errors[0]!.value, "cup");
  });

  test("free refuses a hand that holds a prop and admits a free hand", () => {
    const holding = motionActionContext(body, {}, { holds: { left: "cup" } });
    requireMotionValue(compileEntry(holding, AutoMovieMotionHumanEntry.free(["right"])));
    const refused = compileEntry(holding, AutoMovieMotionHumanEntry.free(["left"]));
    assert.ok(!refused.success);
    assert.equal(refused.errors[0]!.kind, "affordance");
    assert.equal(refused.errors[0]!.axis, "require.free[0]");
    assert.equal(refused.errors[0]!.value, "cup");
    requireMotionValue(compileEntry(standing, AutoMovieMotionHumanEntry.free(["left", "right"])));
  });

  test("partner requires the named performer and refuses a missing one", () => {
    const partnerContext = motionActionContext(body, {}, {
      partners: [{
        subject: "b",
        body,
        plan: {
          end: 1,
          events: [],
          contacts: [],
          posture: () => motionActionContext(body, {}, { subject: "b" }).entry.posture,
        },
      }],
    });
    requireMotionValue(
      compileEntry(partnerContext, AutoMovieMotionHumanEntry.partner({ partner: "b" })),
    );
    const refused = compileEntry(standing, AutoMovieMotionHumanEntry.partner({ partner: "b" }));
    assert.ok(!refused.success);
    assert.equal(refused.errors[0]!.kind, "participant");
    assert.ok(
      refused.errors[0]!.axis.length > 0,
      `${refused.errors[0]!.axis}`,
    );
  });
});

import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import { AutoMovieCoreFilmTolerance, AutoMovieCoreKinematics } from "@automovie/core";
import { AutoMovieArchetypeBed } from "@automovie/archetypes";

import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPart,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSeated,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { AutoMovieMotionCompiler } from "../../../../compiler/AutoMovieMotionCompiler";
import { evaluatorPrepareRead } from "../../../../internal/evaluator/evaluatorPrepareRead";
import { requireArchetypeFixture } from "../../../../internal/test/requireArchetypeFixture";
import { stagedHangHoldName } from "../../../../internal/suspension-exercise/stagedHangHoldName";
import { humanFixtureBody } from "../../../../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../../../../internal/test/motions/motionActionContext";
import { requireMotionValue } from "../../../../internal/test/motions/requireMotionValue";
import { testAffordance } from "../../../../internal/test/motions/testAffordance";
import { AutoMovieMotionHumanChain } from "../../chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanHandFrame } from "../hand/AutoMovieMotionHumanHandFrame";
import { AutoMovieMotionHumanPosture } from "../../posture/AutoMovieMotionHumanPosture";
import { AutoMovieMotionHumanPerformance } from "../../perform/AutoMovieMotionHumanPerformance";
import { AutoMovieMotionHumanObject } from "../../perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanEveryday } from "../../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanFloor } from "../../../../templates/locomotion/floor/AutoMovieMotionHumanFloor";
import { AutoMovieMotionHumanSeatedTransitions } from "../../../../templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions";
import { AutoMovieMotionHumanEntry } from "../navigation/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanFrame } from "../../../../index";
import { AutoMovieMotionHumanBase } from "./AutoMovieMotionHumanBase";

type Sequence<Instant extends string> = IAutoMovieMotionHumanPhases.ISequence<Instant>;
type Outcome = IAutoMovieResult<
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPrepared | null
>;

const sequence = <Instant extends string>(
  phases: readonly IAutoMovieMotionHumanPhases.IPhase<Instant>[],
): Sequence<Instant> => ({ phases });

const identity = { x: 0, y: 0, z: 0, w: 1 } as const;

const world = (position: IAutoMovieVector3) =>
  ({
    type: "world" as const,
    transform: { position, rotation: identity },
  });

const seatOf = (body: IAutoMovieMotionHumanBody): IAutoMovieMotionHumanSeated.ISeat => ({
  at: {
    x: 0,
    y: body.measure.ankleHeight + body.measure.shank - body.measure.thighRadius,
    z: body.rest[AutoMovieGeometryBoneIndex.leftFoot]!.z - 0.1,
  },
  yaw: 0,
  depth: 0.45,
});

function samePrepared(
  body: IAutoMovieMotionHumanBody,
  context: IAutoMovieMotionHumanActionContext,
  first: IAutoMovieMotionHumanPrepared,
  second: IAutoMovieMotionHumanPrepared,
): void {
  assert.ok(
    Math.abs(second.end - first.end) <= 1e-9,
    `${second.end} s against ${first.end} s`,
  );
  assert.deepEqual(
    second.events.map(({ name }) => name),
    first.events.map(({ name }) => name),
  );
  assert.equal(second.inputs.length, first.inputs.length);
  assert.deepEqual(
    second.inputs.map(({ name }) => name),
    first.inputs.map(({ name }) => name),
  );
  assert.equal(second.contacts.length, first.contacts.length);
  for (const [index, contact] of first.contacts.entries()) {
    const repeat = second.contacts[index]!;
    assert.equal(repeat.part, contact.part);
    assert.equal(repeat.kind, contact.kind);
    assert.ok(Math.abs(repeat.start - contact.start) <= 1e-9);
    assert.ok(Math.abs(repeat.end - contact.end) <= 1e-9);
  }
  const readFirst = read(body, first);
  const readSecond = read(body, second);
  for (let i: number = 0; i <= 8; ++i) {
    const time: number = (i / 8) * first.end;
    const inputs = sampleInputs(context, first, time);
    const a = readFirst(time, inputs, undefined, context.entry.posture);
    const b = readSecond(time, inputs, undefined, context.entry.posture);
    assert.ok(
      AutoMovieGeometryVector3.distance(a.root, b.root) <= 1e-9,
      `root differs at ${time} s`,
    );
    for (const value of [
      Math.abs(a.yaw - b.yaw),
      Math.abs(a.pitch - b.pitch),
      Math.abs(a.roll - b.roll),
    ])
      assert.ok(value <= 1e-9, `orientation differs at ${time} s`);
  }
}

function assertMotionLaws(
  body: IAutoMovieMotionHumanBody,
  context: IAutoMovieMotionHumanActionContext,
  motion: IAutoMovieMotionHumanPrepared,
): void {
  if (!(motion.end > 0)) return;
  const readMotion = read(body, motion);
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  let previous: IAutoMovieVector3 | undefined;
  const step: number = motion.end / 16;
  for (let i: number = 0; i <= 16; ++i) {
    const time: number = (i / 16) * motion.end;
    const posture = readMotion(
      time,
      sampleInputs(context, motion, time),
      undefined,
      context.entry.posture,
    );
    for (const value of [
      posture.root.x,
      posture.root.y,
      posture.root.z,
      posture.yaw,
      posture.pitch,
      posture.roll,
    ]) {
      assert.ok(Number.isFinite(value), `non-finite posture value at sample ${i}`);
    }
    for (const angles of Object.values(posture.joints)) {
      if (angles === undefined) continue;
      for (const angle of angles) assert.ok(Number.isFinite(angle), `non-finite joint at sample ${i}`);
    }
    const pose = display(posture);
    const projected = body.projection(pose);
    for (const [index, joint] of pose.joints.entries()) {
      const clamped = projected.joints[index];
      assert.ok(clamped !== undefined);
      for (const axis of ["flexion", "abduction", "twist"] as const) {
        assert.ok(
          Math.abs((joint[axis] ?? 0) - (clamped[axis] ?? 0)) <= AutoMovieCoreFilmTolerance.RANGE,
          `joint ${joint.bone} ${axis} leaves its range at sample ${i}`,
        );
      }
    }
    if (previous !== undefined) {
      const jump = AutoMovieGeometryVector3.distance(posture.root, previous);
      assert.ok(
        jump <= body.measure.stature * 4 * step,
        `root jumps ${jump} m in ${step} s at sample ${i}`,
      );
    }
    previous = posture.root;
  }
}

function confirm(
  context: IAutoMovieMotionHumanActionContext,
  result: Outcome,
  again: () => Outcome,
): Outcome {
  if (!result.success || result.value === null) return result;
  const second = again();
  requireMotionValue(second);
  assert.ok(second.success && second.value !== null);
  samePrepared(context.body, context, result.value, second.value);
  assertMotionLaws(context.body, context, result.value);
  return result;
}

function compilePart(
  context: IAutoMovieMotionHumanActionContext,
  base: IAutoMovieMotionHumanPart,
  timing: Sequence<string>,
): Outcome {
  const prepare = AutoMovieMotionCompiler.human<string>({
    type: "human",
    timing: { type: "input" },
    base,
    parts: [],
    policy: {},
  });
  return confirm(context, prepare(context, { timing }), () => prepare(context, { timing }));
}

function compileOperand<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  operation: IAutoMovieMotionHumanOperand<Instant | "start" | "end">,
  timing: Sequence<Instant>,
): Outcome {
  const prepare = AutoMovieMotionCompiler.human<Instant>({
    type: "human",
    timing: { type: "input" },
    base: { type: "input", operation: operation.type, index: 0 },
    parts: [],
    policy: {},
  });
  return confirm(
    context,
    prepare(context, { timing, operands: [operation] }),
    () => prepare(context, { timing, operands: [operation] }),
  );
}

function compileTimed<Name extends string, Operation extends IAutoMovieMotionHumanOperand<Name | "start" | "end">>(
  context: IAutoMovieMotionHumanActionContext,
  timed: {
    clock: Sequence<Name>;
    operation: Operation;
  },
): Outcome {
  return compileOperand(context, timed.operation, timed.clock);
}

const read = (body: IAutoMovieMotionHumanBody, motion: IAutoMovieMotionHumanPrepared) =>
  evaluatorPrepareRead(body, motion);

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

const rootAt = (
  body: IAutoMovieMotionHumanBody,
  motion: IAutoMovieMotionHumanPrepared,
  context: IAutoMovieMotionHumanActionContext,
  t: number,
): IAutoMovieVector3 =>
  read(body, motion)(
    t,
    sampleInputs(context, motion, t),
    undefined,
    context.entry.posture,
  ).root;

const boneAt = (
  body: IAutoMovieMotionHumanBody,
  motion: IAutoMovieMotionHumanPrepared,
  context: IAutoMovieMotionHumanActionContext,
  t: number,
  bone: "hips" | "head" | "leftHand" | "rightHand",
): IAutoMovieVector3 => {
  const posture = read(body, motion)(
    t,
    sampleInputs(context, motion, t),
    undefined,
    context.entry.posture,
  );
  const pose = AutoMovieMotionHumanPosture.prepareDisplay(body)(posture);
  return body.poseResolution.resolveMap(pose)[AutoMovieGeometryBoneIndex[bone]]!.worldPosition;
};

function events(motion: IAutoMovieMotionHumanPrepared): string[] {
  return motion.events.map(({ name }) => name);
}

function assertRootHeld(
  body: IAutoMovieMotionHumanBody,
  motion: IAutoMovieMotionHumanPrepared,
  context: IAutoMovieMotionHumanActionContext,
): void {
  for (const t of [0, motion.end / 2, motion.end]) {
    const root = rootAt(body, motion, context, t);
    assert.ok(
      AutoMovieGeometryVector3.distance(root, context.entry.posture.root) <= AutoMovieCoreFilmTolerance.SITE,
      `${t} s: ${JSON.stringify(root)}`,
    );
  }
}

function declined(result: Outcome): IAutoMovieMotionError {
  assert.ok(!result.success, "the compiler accepted an impossible input");
  const finding = result.errors[0];
  assert.ok(finding !== undefined);
  return finding;
}

describe("AutoMovieMotionHumanBase declarations in a composition", () => {
  let body: IAutoMovieMotionHumanBody;
  let context: IAutoMovieMotionHumanActionContext;
  let seated: IAutoMovieMotionHumanActionContext;
  let lying: IAutoMovieMotionHumanActionContext;
  let seatedPosture: IAutoMovieMotionHumanActionContext["entry"]["posture"];
  let bar: IAutoMovieMotionHumanProp;
  let barHolds: readonly IAutoMovieMotionHumanBase.IHold[];
  let hanging: IAutoMovieMotionHumanActionContext;
  let ropeBar: IAutoMovieMotionHumanProp;
  let ropeContext: IAutoMovieMotionHumanActionContext;

  beforeAll(async () => {
    body = await humanFixtureBody("m-average");
    context = motionActionContext(body, {});
    const seat = seatOf(body);
    const sitTiming = sequence<"forward" | "contact" | "seated">([
      { name: "forward", length: 0.5, fixed: true, event: false },
      { name: "contact", length: 0.5, fixed: true, event: false },
      { name: "seated", length: 0.5, fixed: true, event: false },
    ]);
    const sitMotion = requireMotionValue(
      compileOperand(
        context,
        AutoMovieMotionHumanBase.sitDown<"forward" | "contact" | "seated">({
          times: { forward: "forward", contact: "contact", seated: "seated" },
          seat,
        }),
        sitTiming,
      ),
    );
    seatedPosture = read(body, sitMotion)(
      sitMotion.end,
      sampleInputs(context, sitMotion, sitMotion.end),
      undefined,
      context.entry.posture,
    );
    seated = motionActionContext(
      body,
      {},
      {
        base: { kind: "seated", seat },
        posture: seatedPosture,
        supports: [
          { part: "leftFoot", kind: "plant", support: { kind: "ground" } },
          { part: "rightFoot", kind: "plant", support: { kind: "ground" } },
          { part: "seat", kind: "seat", support: { kind: "ground" } },
        ],
      },
    );
    const lieTiming = sequence<"go" | "sit" | "floor">([
      { name: "go", length: 0.5, fixed: true, event: false },
      { name: "sit", length: 0.5, fixed: true, event: false },
      { name: "floor", length: 0.5, fixed: true, event: false },
    ]);
    const lieMotion = requireMotionValue(
      compileOperand(
        context,
        AutoMovieMotionHumanBase.lieDown<"go" | "sit" | "floor">({
          start: "go",
          route: [
            { posture: "sit", time: "sit" },
            { posture: "supine", time: "floor" },
          ],
        }),
        lieTiming,
      ),
    );
    const endPosture = read(body, lieMotion)(
      lieMotion.end,
      sampleInputs(context, lieMotion, lieMotion.end),
      undefined,
      context.entry.posture,
    );
    lying = motionActionContext(body, {}, { base: { kind: "lying" }, posture: endPosture });

    const hangPosture = {
      root: { x: 0, y: 0.5, z: 0 },
      yaw: 0,
      pitch: 0,
      roll: 0,
      limbs: {},
      joints: { leftUpperArm: [170, 0, 0], rightUpperArm: [170, 0, 0] },
    } as const;
    const entered = motionActionContext(body, {}, { posture: hangPosture });
    const grasps = (["left", "right"] as const).map((side) =>
      AutoMovieMotionHumanHandFrame.prepareOfPose(body, side, "grip")(entered.entry.pose).point,
    );
    const centre = AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.add(grasps[0]!, grasps[1]!), 0.5);
    bar = {
      subject: "bar",
      fixed: true,
      frame: { position: centre, rotation: identity },
      points: {},
      affordances: [testAffordance("bar", "bar", { x: 0, y: 0, z: 0 })],
    };
    barHolds = (["left", "right"] as const).map((side, index) => ({
      effector: { type: "hand" as const, side },
      kind: "grip" as const,
      target: {
        type: "offset" as const,
        of: { type: "site" as const, entity: "bar", site: "bar" },
        transform: {
          position: AutoMovieGeometryVector3.subtract(grasps[index]!, centre),
          rotation: identity,
        },
      },
    }));
    const supports = (["left", "right"] as const).map((side, index) => ({
      kind: "grip" as const,
      part: `${side}Hand` as const,
      support: {
        kind: "prop" as const,
        subject: "bar",
        point: stagedHangHoldName("bar", barHolds[index]!.target),
      },
    }));
    hanging = motionActionContext(body, {}, {
      posture: hangPosture,
      props: [bar],
      supports,
      base: { kind: "hanging" },
    });

    ropeBar = {
      subject: "rope",
      fixed: true,
      frame: { position: { x: 0, y: 1.6, z: 0 }, rotation: identity },
      points: {},
      affordances: [testAffordance("bar", "bar", { x: 0, y: 0, z: 0 }, identity, { length: 2 })],
    };
    ropeContext = motionActionContext(body, {}, { props: [ropeBar] });
  });

  test("entered keeps the entry posture, admits only the required base and releases the named arm bearing", () => {
    const timing = sequence<"hold">([{ name: "hold", length: 0.5, fixed: true }]);
    const plain = requireMotionValue(
      compilePart(context, AutoMovieMotionHumanBase.entered(), timing),
    );
    assertRootHeld(body, plain, context);
    assert.equal(plain.end, 0.5);

    const admitted = requireMotionValue(
      compilePart(
        context,
        AutoMovieMotionHumanBase.entered({ require: AutoMovieMotionHumanEntry.base(["standing"]) }),
        timing,
      ),
    );
    assertRootHeld(body, admitted, context);

    const refused = declined(
      compilePart(
        context,
        AutoMovieMotionHumanBase.entered({ require: AutoMovieMotionHumanEntry.base(["seated"]) }),
        timing,
      ),
    );
    assert.equal(refused.kind, "base");
    assert.equal(refused.axis, "base");
    assert.equal(refused.value, "standing");

    const bearingContext = motionActionContext(
      body,
      {},
      {
        supports: [
          { part: "leftFoot", kind: "plant", support: { kind: "ground" } },
          { part: "rightFoot", kind: "plant", support: { kind: "ground" } },
          { part: "rightHand", kind: "plant", support: { kind: "ground" } },
        ],
      },
    );
    const held = requireMotionValue(
      compilePart(bearingContext, AutoMovieMotionHumanBase.entered(), timing),
    );
    const released = requireMotionValue(
      compilePart(bearingContext, AutoMovieMotionHumanBase.entered({ releaseArm: "right" }), timing),
    );
    assert.ok(held.contacts.some(({ part }) => part === "rightHand"));
    assert.ok(!released.contacts.some(({ part }) => part === "rightHand"));
    assert.ok(released.contacts.some(({ part }) => part === "leftFoot"));
  });

  test("enteredStanding admits standing or airborne entries, refuses seated, and releases the named arm bearing", () => {
    const timing = sequence<"hold">([{ name: "hold", length: 0.5, fixed: true }]);
    const standing = requireMotionValue(
      compilePart(context, AutoMovieMotionHumanBase.enteredStanding(), timing),
    );
    assertRootHeld(body, standing, context);

    const airborne = motionActionContext(body, {}, { base: { kind: "airborne" } });
    const landed = requireMotionValue(
      compilePart(airborne, AutoMovieMotionHumanBase.enteredStanding(), timing),
    );
    assertRootHeld(body, landed, airborne);

    const refused = declined(compilePart(seated, AutoMovieMotionHumanBase.enteredStanding(), timing));
    assert.equal(refused.kind, "base");
    assert.equal(refused.axis, "base");
    assert.equal(refused.value, "seated");

    const bearingContext = motionActionContext(
      body,
      {},
      {
        base: { kind: "airborne" },
        supports: [
          { part: "leftFoot", kind: "plant", support: { kind: "ground" } },
          { part: "rightFoot", kind: "plant", support: { kind: "ground" } },
          { part: "leftHand", kind: "plant", support: { kind: "ground" } },
        ],
      },
    );
    const released = requireMotionValue(
      compilePart(bearingContext, AutoMovieMotionHumanBase.enteredStanding({ releaseArm: "left" }), timing),
    );
    assert.ok(!released.contacts.some(({ part }) => part === "leftHand"));
    assert.ok(released.contacts.some(({ part }) => part === "leftFoot"));
  });

  test("requireStationarySeatAndFeet refuses a seated entry with no seat support", () => {
    const timing = sequence<"hold">([{ name: "hold", length: 0.5, fixed: true }]);
    const missing = motionActionContext(
      body,
      {},
      {
        base: { kind: "seated", seat: seatOf(body) },
        posture: seatedPosture,
        supports: [
          { part: "leftFoot", kind: "plant", support: { kind: "ground" } },
          { part: "rightFoot", kind: "plant", support: { kind: "ground" } },
        ],
      },
    );
    const refused = compilePart(
      missing,
      AutoMovieMotionHumanBase.requireStationarySeatAndFeet(),
      timing,
    );
    assert.ok(!refused.success, "a seated entry without a seat support was accepted");
    assert.ok(!refused.success && refused.errors[0]!.reason.length > 0);
  });

  test("requireStationarySeatAndFeet admits fixed seat and feet and refuses a moving seat", () => {
    const timing = sequence<"hold">([{ name: "hold", length: 0.5, fixed: true }]);
    const admitted = requireMotionValue(
      compilePart(seated, AutoMovieMotionHumanBase.requireStationarySeatAndFeet(), timing),
    );
    assertRootHeld(body, admitted, seated);
    assert.ok(admitted.contacts.some(({ part }) => part === "seat"));

    const seat = seatOf(body);
    const carriage = motionActionContext(
      body,
      {},
      {
        base: { kind: "seated", seat },
        supports: [
          { part: "leftFoot", kind: "plant", support: { kind: "ground" } },
          { part: "rightFoot", kind: "plant", support: { kind: "ground" } },
          {
            part: "seat",
            kind: "seat",
            support: { kind: "prop", subject: "stool", point: "seat" },
          },
        ],
        props: [
          {
            subject: "stool",
            frame: { position: { x: 0, y: 0, z: 0 }, rotation: identity },
            points: { seat: { point: { x: 0, y: 0, z: 0 }, normal: { x: 0, y: 1, z: 0 } } },
            motion: (time: number) => ({
              position: { x: time, y: 0, z: 0 },
              rotation: identity,
            }),
          },
        ],
      },
    );
    const refused = declined(
      compilePart(carriage, AutoMovieMotionHumanBase.requireStationarySeatAndFeet(), timing),
    );
    assert.equal(refused.kind, "affordance");
    assert.equal(refused.axis, "seat");
    assert.equal(refused.value, "stool");

    const standing = declined(
      compilePart(context, AutoMovieMotionHumanBase.requireStationarySeatAndFeet(), timing),
    );
    assert.equal(standing.kind, "base");
    assert.equal(standing.axis, "base");
    assert.equal(standing.value, "standing");
  });

  test("seat holds a seated entry without requiring its support to rest", () => {
    const timing = sequence<"hold">([{ name: "hold", length: 0.5, fixed: true }]);
    const admitted = requireMotionValue(
      compilePart(seated, AutoMovieMotionHumanBase.seat(), timing),
    );
    assertRootHeld(body, admitted, seated);

    const seat = seatOf(body);
    const moving = motionActionContext(
      body,
      {},
      {
        base: { kind: "seated", seat },
        supports: [
          { part: "leftFoot", kind: "plant", support: { kind: "ground" } },
          { part: "rightFoot", kind: "plant", support: { kind: "ground" } },
          { part: "seat", kind: "seat", support: { kind: "prop", subject: "stool", point: "seat" } },
        ],
        props: [
          {
            subject: "stool",
            frame: { position: { x: 0, y: 0, z: 0 }, rotation: identity },
            points: { seat: { point: { x: 0, y: 0, z: 0 }, normal: { x: 0, y: 1, z: 0 } } },
            motion: (time: number) => ({
              position: { x: time, y: 0, z: 0 },
              rotation: identity,
            }),
          },
        ],
      },
    );
    assertRootHeld(
      body,
      requireMotionValue(compilePart(moving, AutoMovieMotionHumanBase.seat(), timing)),
      moving,
    );
    const refused = declined(compilePart(context, AutoMovieMotionHumanBase.seat(), timing));
    assert.equal(refused.kind, "base");
    assert.equal(refused.axis, "base");
    assert.equal(refused.value, "standing");
  });

  test("kneel holds a kneeling entry and refuses another base", () => {
    const timing = sequence<"hold">([{ name: "hold", length: 0.5, fixed: true }]);
    const kneeling = motionActionContext(body, {}, { base: { kind: "kneeling" } });
    const held = requireMotionValue(
      compileOperand(
        kneeling,
        AutoMovieMotionHumanBase.kneel(),
        timing,
      ),
    );
    assertRootHeld(body, held, kneeling);
    const refused = declined(
      compileOperand(context, AutoMovieMotionHumanBase.kneel(), timing),
    );
    assert.equal(refused.kind, "base");
    assert.equal(refused.axis, "base");
    assert.equal(refused.value, "standing");
  });

  test("lie holds a lying entry and refuses another base", () => {
    const timing = sequence<"hold">([{ name: "hold", length: 0.5, fixed: true }]);
    const lying = motionActionContext(body, {}, { base: { kind: "lying" } });
    const held = requireMotionValue(
      compilePart(lying, AutoMovieMotionHumanBase.lie(), timing),
    );
    assertRootHeld(body, held, lying);
    const refused = declined(compilePart(context, AutoMovieMotionHumanBase.lie(), timing));
    assert.equal(refused.kind, "base");
    assert.equal(refused.axis, "base");
    assert.equal(refused.value, "standing");
  });

  test("stand settles over the entered feet, honours sway, and refuses a non-standing entry", () => {
    const timing = sequence<"hold">([{ name: "hold", length: 1, fixed: true }]);
    const still = requireMotionValue(
      compileOperand(context, AutoMovieMotionHumanBase.stand({ sway: 0 }), timing),
    );
    assertRootHeld(body, still, context);
    const swayed = requireMotionValue(
      compileOperand(context, AutoMovieMotionHumanBase.stand({ sway: 0.02 }), timing),
    );
    const peak = (motion: IAutoMovieMotionHumanPrepared): number =>
      Math.max(
        ...Array.from({ length: 33 }, (_, i) =>
          AutoMovieGeometryVector3.horizontalDistance(
            rootAt(body, motion, context, (i / 32) * motion.end),
            rootAt(body, motion, context, 0),
          ),
        ),
      );
    assert.ok(peak(swayed) > peak(still), `${peak(swayed)} m vs ${peak(still)} m`);
    const refused = declined(
      compileOperand(seated, AutoMovieMotionHumanBase.stand(), timing),
    );
    assert.equal(refused.kind, "base");
    assert.equal(refused.axis, "base");
    assert.equal(refused.value, "seated");
  });

  test("sitDown lowers onto a seat and ends seated, while a nonsensical seat is refused", () => {
    const seat = seatOf(body);
    const timing = sequence<"forward" | "contact" | "seated">([
      { name: "forward", length: 0.5, fixed: true, event: false },
      { name: "contact", length: 0.5, fixed: true, event: false },
      { name: "seated", length: 0.5, fixed: true, event: false },
    ]);
    const operation = AutoMovieMotionHumanBase.sitDown<"forward" | "contact" | "seated">({
      times: { forward: "forward", contact: "contact", seated: "seated" },
      seat,
    });
    const motion = requireMotionValue(compileOperand(context, operation, timing));
    assert.equal(motion.ends?.kind, "seated");
    assert.ok(motion.contacts.some(({ part }) => part === "seat"));

    const refused = declined(
      compileOperand(
        context,
        AutoMovieMotionHumanBase.sitDown({
          times: { contact: "contact", seated: "seated" },
          seat: { ...seat, at: { x: 0, y: seat.at!.y - 0.3, z: seat.at!.z } },
        }),
        timing,
      ),
    );
    assert.ok(refused.axis.length > 0 && refused.reason.length > 0, JSON.stringify(refused));
    assert.ok(refused.kind === "parameter" || refused.kind === "affordance" || refused.kind === "base" || refused.kind === "reach", JSON.stringify(refused));
  });

  test("prepareSeating returns a timed sit with a crossed option and a seated end", () => {
    const seat = seatOf(body);
    const seatedPlan = compileTimed(
      context,
      AutoMovieMotionHumanBase.prepareSeating({ seat, descent: 0.9, forward: 0.6, settle: 0.5, hold: 0.5 }),
    );
    const motion = requireMotionValue(seatedPlan);
    assert.equal(motion.ends?.kind, "seated");
    assert.ok(events(motion).includes("seated"), events(motion).join());
    assert.ok(motion.end >= 2, `${motion.end} s`);
    const crossed = requireMotionValue(
      compileTimed(
        context,
        AutoMovieMotionHumanBase.prepareSeating({
          seat, descent: 0.9, forward: 0.6, settle: 0.5, hold: 0.4,
          cross: {
            duration: 0.6,
            target: {
              type: "proportional",
              of: { type: "link", link: "rightFoot" },
              axes: "heading",
              x: { shares: { hipHalfWidth: -0.8 } },
              z: { shares: { hipHalfWidth: 1.2 } },
            },
          },
        }),
      ),
    );
    assert.equal(crossed.ends?.kind, "seated");
    assert.ok(events(crossed).includes("crossed"), events(crossed).join());
    assert.ok(crossed.end > motion.end, `${crossed.end} s vs ${motion.end} s`);
  });

  test("standUp rises from a fixed seat to standing and measureRise times a phase from it", () => {
    const timing = sequence<"ready" | "seatOff" | "standing">([
      { name: "ready", length: 0.2, fixed: true, event: false },
      { name: "seatOff", length: 0.5, fixed: true, event: false },
      { name: "standing", length: 0.8, fixed: true, event: false },
    ]);
    const rise = AutoMovieMotionHumanBase.standUp<"seatOff" | "standing">({
      times: { seatOff: "seatOff", standing: "standing" },
    });
    const motion = requireMotionValue(compileOperand(seated, rise, timing));
    assert.equal(motion.ends?.kind, "standing");
    assert.ok(events(motion).includes("standing") || events(motion).includes("seatOff"), events(motion).join());

    const measuredTiming = sequence<"prepare" | "seatOff" | "standing">([
      {
        name: "prepare",
        length: AutoMovieMotionHumanBase.measureRise(rise, { end: "seatOff" }),
      },
      {
        name: "seatOff",
        length: AutoMovieMotionHumanBase.measureRise(rise, {
          start: "seatOff",
          end: "standing",
        }),
      },
      { name: "standing", length: 0.5, fixed: true, event: false },
    ]);
    const measured = requireMotionValue(compileOperand(seated, rise, measuredTiming));
    assert.ok(measured.end > 0.5, `${measured.end} s`);

    const refused = declined(
      compileOperand(context, AutoMovieMotionHumanBase.standUp({
        times: { seatOff: "seatOff", standing: "standing" },
      }), timing),
    );
    assert.equal(refused.kind, "base");
    assert.equal(refused.axis, "base");
    assert.equal(refused.value, "standing");
  });

  test("kneelDown lowers onto the requested knee and rises back to standing", () => {
    const timing = sequence<"lowering" | "stepping" | "contact" | "settled">([
      { name: "lowering", length: 0.5, fixed: true, event: false },
      { name: "stepping", length: 0.5, fixed: true, event: false },
      { name: "contact", length: 0.5, fixed: true, event: false },
      { name: "settled", length: 0.5, fixed: true, event: false },
    ]);
    const kneel = AutoMovieMotionHumanBase.kneelDown<
      "lowering" | "stepping" | "contact" | "settled" | "end"
    >({
      knees: "one",
      lead: "right",
      hands: "thigh",
      heldUntil: "end",
      posture: { left: { hip: 90, knee: 90 }, right: { knee: 90 } },
      times: {
        start: "lowering",
        stepped: "stepping",
        contact: "contact",
        settled: "settled",
      },
    });
    const held = requireMotionValue(compileOperand(context, kneel, timing));
    assert.equal(held.ends?.kind, "kneeling");
    assert.ok(held.contacts.length > 0);

    const riseTiming = sequence<"lowering" | "stepping" | "contact" | "settled" | "stand">([
      { name: "lowering", length: 0.5, fixed: true, event: false },
      { name: "stepping", length: 0.5, fixed: true, event: false },
      { name: "contact", length: 0.5, fixed: true, event: false },
      { name: "settled", length: 0.5, fixed: true, event: false },
      { name: "stand", length: 0.5, fixed: true, event: false },
    ]);
    const withRise = AutoMovieMotionHumanBase.kneelDown<
      "lowering" | "stepping" | "contact" | "settled" | "stand"
    >({
      knees: "one",
      lead: "right",
      hands: "thigh",
      heldUntil: "settled",
      posture: { left: { hip: 90, knee: 90 }, right: { knee: 90 } },
      times: {
        start: "lowering",
        stepped: "stepping",
        contact: "contact",
        settled: "settled",
        back: { start: "settled", step: "settled", end: "stand" },
      },
    });
    const risen = requireMotionValue(compileOperand(context, withRise, riseTiming));
    assert.equal(risen.ends?.kind, "standing");
  });

  test("prepareKneelTransition schedules one-knee and both-knee transitions", () => {
    const transition = requireMotionValue(
      compileTimed(
        context,
        AutoMovieMotionHumanBase.prepareKneelTransition({
          kind: "one", knee: "right", hold: 0.5, rise: true,
          step: 0.5, lower: 0.5, settle: 0.5,
          posture: { left: { hip: 90, knee: 90 }, right: { knee: 90 } },
        }),
      ),
    );
    assert.equal(transition.ends?.kind, "standing");
    assert.ok(events(transition).includes("settled"), events(transition).join());
    const stay = requireMotionValue(
      compileTimed(
        context,
        AutoMovieMotionHumanBase.prepareKneelTransition({
          kind: "both",
          step: 0.5, lower: 0.5, settle: 0.5,
          posture: { both: { knee: 90 } },
          knee: "left",
          hold: 0.5,
          rise: false,
        }),
      ),
    );
    assert.equal(stay.ends?.kind, "kneeling");
    assert.ok(events(stay).includes("settled"), events(stay).join());
  });

  test("scoot shifts along a seat and measureScoot times its phases", () => {
    const timing = sequence<"ready" | "seatOff" | "seatContact">([
      { name: "ready", length: 0.2, fixed: true, event: false },
      { name: "seatOff", length: 0.4, fixed: true, event: false },
      { name: "seatContact", length: 0.6, fixed: true, event: false },
    ]);
    const scoot = AutoMovieMotionHumanBase.scoot<"seatOff" | "seatContact">({
      times: { seatOff: "seatOff", seatContact: "seatContact" },
      by: 0.1,
      side: "right",
    });
    const motion = requireMotionValue(compileOperand(seated, scoot, timing));
    assert.equal(motion.ends?.kind, "seated");
    assert.ok(events(motion).includes("seatOff") || events(motion).includes("seatContact"));

    const measuredTiming = sequence<"prepare" | "seatOff" | "seatContact">([
      {
        name: "prepare",
        length: AutoMovieMotionHumanBase.measureScoot(scoot, { end: "seatOff" }),
      },
      {
        name: "seatOff",
        length: AutoMovieMotionHumanBase.measureScoot(scoot, {
          start: "seatOff",
          end: "seatContact",
        }),
      },
      {
        name: "seatContact",
        length: AutoMovieMotionHumanBase.measureScoot(scoot, { start: "seatContact" }),
      },
    ]);
    const measured = requireMotionValue(compileOperand(seated, scoot, measuredTiming));
    assert.ok(measured.end > 0, `${measured.end} s`);

    const refused = declined(
      compileOperand(seated, AutoMovieMotionHumanBase.scoot({
        times: { seatOff: "seatOff", seatContact: "seatContact" },
        by: 2,
      }), timing),
    );
    assert.equal(refused.kind, "parameter");
  });

  test("brace sets a lowered wide stance and carries the authored anticipation target", () => {
    const timing = sequence<"ready" | "set">([
      { name: "ready", length: 0.2, fixed: true, event: false },
      { name: "set", length: 0.8, fixed: true },
    ]);
    const brace = AutoMovieMotionHumanBase.brace(
      { time: "set" },
      { target: { kind: "point", frame: "world", at: { x: 0, y: 1.2, z: 1 } } },
    );
    const motion = requireMotionValue(compileOperand(context, brace, timing));
    assert.ok(events(motion).includes("set"), events(motion).join());
    const refused = declined(
      compileOperand(
        context,
        AutoMovieMotionHumanBase.brace<"ready" | "set">(
          { time: "ready" },
          { target: { kind: "none" } },
        ),
        timing,
      ),
    );
    assert.equal(refused.axis, "time");
  });

  test("dip lowers and returns the hips over the planted feet without a step", () => {
    const timing = sequence<"down" | "deepest" | "up">([
      { name: "down", length: 0.4, fixed: true, event: false },
      { name: "deepest", length: 0.4, fixed: true, event: false },
      { name: "up", length: 0.4, fixed: true, event: false },
    ]);
    const motion = requireMotionValue(
      compileOperand(
        context,
        AutoMovieMotionHumanBase.dip<"down" | "deepest" | "up">({
          times: { start: "down", deepest: "deepest", end: "up" },
          depth: 0.12,
        }),
        timing,
      ),
    );
    const top = rootAt(body, motion, context, 0).y;
    const low = rootAt(body, motion, context, motion.end * 0.5).y;
    assert.ok(top - low > 0.02, `${top - low} m`);
    const endY = rootAt(body, motion, context, motion.end).y;
    assert.ok(
      Math.abs(endY - top) <= AutoMovieCoreFilmTolerance.SITE,
      `${endY} m at the end, ${top} m at the start`,
    );
  });

  test("dip refuses a negative depth", () => {
    const timing = sequence<"down" | "deepest" | "up">([
      { name: "down", length: 0.4, fixed: true, event: false },
      { name: "deepest", length: 0.4, fixed: true, event: false },
      { name: "up", length: 0.4, fixed: true, event: false },
    ]);
    const refused = declined(
      compileOperand(
        context,
        AutoMovieMotionHumanBase.dip<"down" | "deepest" | "up">({
          times: { start: "down", deepest: "deepest", end: "up" },
          depth: -0.1,
        }),
        timing,
      ),
    );
    assert.equal(refused.kind, "parameter");
    assert.ok(refused.axis.startsWith("sink"), refused.axis);
  });

  test("footwork steps onto authored footfalls and ends standing", () => {
    const timing = sequence<"move" | "land" | "finish">([
      { name: "move", length: 0.4, fixed: true, event: false },
      { name: "land", length: 0.4, fixed: true, event: false },
      { name: "finish", length: 0.4, fixed: true, event: false },
    ]);
    const motion = requireMotionValue(
      compileOperand(
        context,
        AutoMovieMotionHumanBase.footwork<"move" | "land" | "finish">({
          start: "move",
          end: "finish",
          steps: [
            {
              side: "left",
              leave: "move",
              time: "land",
              target: world({ x: 0.2, y: 0, z: 0.3 }),
            },
          ],
        }),
        timing,
      ),
    );
    assert.equal(motion.ends?.kind, "standing");
    const moved = rootAt(body, motion, context, motion.end);
    assert.ok(Math.hypot(moved.x, moved.z) > 0.02, JSON.stringify(moved));
    const refused = declined(
      compileOperand(
        context,
        AutoMovieMotionHumanBase.footwork({
          start: "move",
          end: "finish",
          steps: [
            {
              side: "left",
              time: "move",
              target: world({ x: 0, y: 0, z: 0.3 }),
            },
          ],
        }),
        timing,
      ),
    );
    assert.ok(refused.axis.length > 0);
  });

  test("fly carries the root along the authored route and refuses a route with one point", () => {
    const timing = sequence<"go">([{ name: "go", length: 1, fixed: true }]);
    const start = context.entry.posture.root;
    const end = { x: 0, y: 1.2, z: 2 };
    const motion = requireMotionValue(
      compileOperand(
        context,
        AutoMovieMotionHumanBase.fly({
          start: "start",
          end: "end",
          route: [start, { x: 0, y: 1, z: 1 }, end],
        }),
        timing,
      ),
    );
    const arrived = rootAt(body, motion, context, motion.end);
    assert.ok(AutoMovieGeometryVector3.distance(arrived, end) <= AutoMovieCoreFilmTolerance.SITE, JSON.stringify(arrived));
    const landed = requireMotionValue(
      compileOperand(
        context,
        AutoMovieMotionHumanBase.fly({
          start: "start",
          end: "end",
          route: [
            start,
            { x: 0, y: start.y + 0.8, z: 1 },
            { x: 0, y: start.y, z: 2 },
          ],
          land: true,
        }),
        timing,
      ),
    );
    assert.equal(landed.ends?.kind, "standing");
    const refused = declined(
      compileOperand(
        context,
        AutoMovieMotionHumanBase.fly({ start: "start", end: "end", route: [start] }),
        timing,
      ),
    );
    assert.equal(refused.axis, "route");
  });

  test("travel walks to the target and stands, while a too-short window is refused", () => {
    const target = { x: 0, y: 0, z: 1.2 };
    const timing = sequence<"move" | "done">([
      { name: "move", length: 3, fixed: true, event: false },
      { name: "done", length: 0.5, fixed: true, event: false },
    ]);
    const travel = AutoMovieMotionHumanBase.travel<"move" | "done">({
      target: world(target),
      start: "move",
      end: "done",
    });
    const motion = requireMotionValue(compileOperand(context, travel, timing));
    assert.equal(motion.ends?.kind, "standing");
    const arrived = boneAt(body, motion, context, motion.end, "hips");
    assert.ok(
      AutoMovieGeometryVector3.horizontalDistance(arrived, target) <= 0.05,
      `${arrived.x}, ${arrived.z}`,
    );
    const short = declined(
      compileOperand(
        context,
        travel,
        sequence<"move" | "done">([
          { name: "move", length: 0.1, fixed: true, event: false },
          { name: "done", length: 0.05, fixed: true, event: false },
        ]),
      ),
    );
    assert.equal(short.axis, "from");
  });

  test("route sizes a travel phase from the walk it plans, including a pass span", () => {
    const target = { x: 0, y: 0, z: 1.2 };
    const stop = { x: 0, y: 0, z: 0.5 };
    const travel = AutoMovieMotionHumanBase.travel<"move" | "pass" | "done">({
      target: world(target),
      start: "move",
      end: "done",
      pass: { target: world(stop), time: "pass" },
    });
    const timing = sequence<"move" | "pass" | "done">([
      { name: "move", length: AutoMovieMotionHumanBase.route(travel, { end: "pass" }) },
      { name: "pass", length: AutoMovieMotionHumanBase.route(travel, { start: "pass" }) },
      { name: "done", length: 0 },
    ]);
    const motion = requireMotionValue(compileOperand(context, travel, timing));
    assert.equal(motion.ends?.kind, "standing");
    assert.ok(motion.end > 0, `${motion.end} s`);
    const arrived = boneAt(body, motion, context, motion.end, "hips");
    assert.ok(
      AutoMovieGeometryVector3.horizontalDistance(arrived, target) <= 0.05,
      `${arrived.x}, ${arrived.z}`,
    );
  });

  test("lieDown goes through floor postures to the floor and refuses a route ending on the way", () => {
    const timing = sequence<"go" | "sit" | "floor">([
      { name: "go", length: 0.5, fixed: true, event: false },
      { name: "sit", length: 0.5, fixed: true, event: false },
      { name: "floor", length: 0.5, fixed: true, event: false },
    ]);
    const motion = requireMotionValue(
      compileOperand(
        context,
        AutoMovieMotionHumanBase.lieDown<"go" | "sit" | "floor">({
          start: "go",
          route: [
            { posture: "sit", time: "sit" },
            { posture: "supine", time: "floor" },
          ],
        }),
        timing,
      ),
    );
    assert.equal(motion.ends?.kind, "lying");
    const before = boneAt(body, motion, context, 0, "hips");
    const end = boneAt(body, motion, context, motion.end, "hips");
    assert.ok(end.y < before.y - 0.3, `${end.y} m from ${before.y} m`);
    const refused = declined(
      compileOperand(
        context,
        AutoMovieMotionHumanBase.lieDown({
          start: "go",
          route: [{ posture: "kneel", time: "sit" }],
        }),
        timing,
      ),
    );
    assert.equal(refused.axis, "route");
  });

  test("tumble rolls a lying body about its length and refuses another axis", () => {
    const timing = sequence<"roll">([{ name: "roll", length: 2, fixed: true }]);
    const motion = requireMotionValue(
      compileOperand(
        lying,
        AutoMovieMotionHumanBase.tumble({
          axis: "long",
          turns: 0.5,
          start: "start",
          end: "end",
        }),
        timing,
      ),
    );
    const before = read(body, motion)(
      0,
      sampleInputs(lying, motion, 0),
      undefined,
      lying.entry.posture,
    );
    const after = read(body, motion)(
      motion.end,
      sampleInputs(lying, motion, motion.end),
      undefined,
      lying.entry.posture,
    );
    assert.ok(Math.abs(after.roll - before.roll) > 45 || Math.abs(after.pitch - before.pitch) > 45);
    const refused = declined(
      compileOperand(
        lying,
        AutoMovieMotionHumanBase.tumble({
          axis: "transverse",
          turns: 1,
          start: "start",
          end: "end",
        }),
        timing,
      ),
    );
    assert.equal(refused.axis, "axis");
    const risen = declined(
      compileOperand(
        lying,
        AutoMovieMotionHumanBase.tumble({
          axis: "long",
          turns: 0.5,
          start: "start",
          end: "end",
          risen: "end",
        }),
        timing,
      ),
    );
    assert.equal(risen.axis, "risen");
  });

  test("prepareLogRoll rolls by half turns on its own clock", () => {
    const half = requireMotionValue(
      compileTimed(
        lying,
        AutoMovieMotionHumanBase.prepareLogRoll({
          type: "halfTurns",
          toward: "left",
          halfTurns: 1,
        }),
      ),
    );
    assert.ok(half.end > 0, `${half.end} s`);
  });

  test("prepareLogRoll rolls to a floor point on its own clock", () => {
    const to = requireMotionValue(
      compileTimed(
        lying,
        AutoMovieMotionHumanBase.prepareLogRoll({
          type: "to",
          toward: "left",
          to: { x: 0.5, y: 0, z: 0 },
          end: "prone",
        }),
      ),
    );
    assert.ok(to.end > 0, `${to.end} s`);
    const moved = rootAt(body, to, lying, to.end);
    assert.ok(Math.hypot(moved.x, moved.z) > 0.05, JSON.stringify(moved));
  });

  for (const direction of ["forward", "backward"] as const) {
    test(`roll returns ${direction} from standing`, () => {
      const timing = sequence<"down" | "tuck" | "over" | "up">([
        { name: "down", length: 0.4, fixed: true, event: false },
        { name: "tuck", length: 0.4, fixed: true, event: false },
        { name: "over", length: 0.4, fixed: true, event: false },
        { name: "up", length: 0.4, fixed: true, event: false },
      ]);
      const motion = requireMotionValue(
        compileOperand(
          context,
          AutoMovieMotionHumanBase.roll<"down" | "tuck" | "over" | "up">({
            start: "down",
            tucked: "tuck",
            tuck: { trunk: { spine: [30, 0, 0], neck: 25 }, both: { hip: 110, knee: 125 } },
            rolled: "over",
            risen: "up",
            direction,
          }),
          timing,
        ),
      );
      assert.equal(motion.ends?.kind, "standing");
      assert.ok(events(motion).includes("rolled") || events(motion).includes("risen"), events(motion).join());
    });
  }

  test("getUp rises from lying through the route and ends standing", () => {
    const timing = sequence<"up" | "sit" | "squat" | "stood">([
      { name: "up", length: 0.4, fixed: true, event: false },
      { name: "sit", length: 0.4, fixed: true, event: false },
      { name: "squat", length: 0.4, fixed: true, event: false },
      { name: "stood", length: 0.4, fixed: true, event: false },
    ]);
    const motion = requireMotionValue(
      compileOperand(
        lying,
        AutoMovieMotionHumanBase.getUp<"up" | "sit" | "squat" | "stood">({
          start: "up",
          lead: "right",
          route: [
            { stage: "sit", time: "sit", posture: { both: { hip: 90, knee: 90 } } },
            { stage: "squat", time: "squat", posture: { trunk: { pitch: 30 }, both: { hip: 110, knee: 115 } } },
            { stage: "stood", time: "stood", posture: { trunk: { pitch: 0 } } },
          ],
        }),
        timing,
      ),
    );
    assert.equal(motion.ends?.kind, "standing");
    const end = rootAt(body, motion, lying, motion.end);
    assert.ok(end.y > lying.entry.posture.root.y + 0.1, `${end.y} m`);
  });

  test("support carries a keyed support sequence and a stances sequence, refusing empty contacts", () => {
    const timing = sequence<"hold">([{ name: "hold", length: 1, fixed: true }]);
    const keyed = requireMotionValue(
      compileOperand(
        context,
        AutoMovieMotionHumanBase.support({
          contacts: [
            { effector: { type: "foot", side: "left" }, target: world({ x: 0.15, y: 0, z: 0.1 }) },
            { effector: { type: "foot", side: "right" }, target: world({ x: -0.15, y: 0, z: -0.1 }) },
          ],
          ends: "standing",
        }),
        timing,
      ),
    );
    assert.equal(keyed.ends?.kind, "standing");
    assert.ok(keyed.contacts.some(({ part }) => part === "leftFoot"));
    const stance = requireMotionValue(
      compileOperand(
        context,
        AutoMovieMotionHumanBase.support({
          stances: [
            {
              contacts: [
                { part: "leftFoot", kind: "bear" },
                { part: "rightFoot", kind: "bear" },
              ],
            },
          ],
          ends: { kind: "standing" },
        }),
        timing,
      ),
    );
    assert.equal(stance.ends?.kind, "standing");
    const refused = declined(
      compileOperand(context, AutoMovieMotionHumanBase.support({ contacts: [] }), timing),
    );
    assert.equal(refused.axis, "contacts");
  });

  test("crawlDown lowers onto the hands and palms, and refuses prone on the floor plane", () => {
    const timing = sequence<"lower" | "palms" | "down">([
      { name: "lower", length: 0.5, fixed: true, event: false },
      { name: "palms", length: 0.5, fixed: true, event: false },
      { name: "down", length: 0.5, fixed: true, event: false },
    ]);
    const crawlDown = AutoMovieMotionHumanBase.crawlDown<"lower" | "palms" | "down">({
      start: "lower",
      palms: "palms",
      end: "down",
    });
    const motion = requireMotionValue(compileOperand(context, crawlDown, timing));
    const before = boneAt(body, motion, context, 0, "hips");
    const end = boneAt(body, motion, context, motion.end, "hips");
    assert.ok(end.y < before.y - 0.15, `${end.y} m from ${before.y} m`);
    assert.ok(motion.contacts.some(({ part }) => part === "leftHand"));
    assert.ok(motion.contacts.some(({ part }) => part === "rightHand"));
    const refused = declined(
      compileOperand(
        context,
        AutoMovieMotionHumanBase.crawlDown({ start: "lower", palms: "palms", end: "down", posture: "prone" }),
        timing,
      ),
    );
    assert.equal(refused.axis, "posture");
  });

  test("swim and measureSwim keep the immersed base and time whole strokes", () => {
    const swim = AutoMovieMotionHumanBase.swim({
      stroke: "treadWater",
      cycles: 2,
      water: 1,
      start: "start",
      end: "end",
    });
    const timing = sequence<"swim">([
      { name: "swim", length: AutoMovieMotionHumanBase.measureSwim(swim), fixed: true },
    ]);
    const motion = requireMotionValue(compileOperand(context, swim, timing));
    assert.equal(motion.ends?.kind, "immersed");
    assert.ok(events(motion).includes("stroke1"), events(motion).join());
    assert.ok(events(motion).includes("stroke2"), events(motion).join());
    assert.ok(motion.end > 0, `${motion.end} s`);
    const refused = declined(
      compileOperand(
        context,
        AutoMovieMotionHumanBase.swim({ stroke: "treadWater", cycles: 0, water: 1, start: "start", end: "end" }),
        timing,
      ),
    );
    assert.equal(refused.axis, "cycles");
  });

  test("crawl travels on hands and knees through the authored window", () => {
    const timing = sequence<"settling" | "settled">([
      { name: "settling", length: 0.5, fixed: true, event: false },
      { name: "settled", length: 0.5, fixed: true },
    ]);
    const crawl = AutoMovieMotionHumanBase.crawl({
      kind: "knees",
      count: 1,
      start: "start",
      settled: "settled",
      end: "end",
    });
    const motion = requireMotionValue(compileOperand(context, crawl, timing));
    assert.ok(motion.end > 0, `${motion.end} s`);
    assert.ok(motion.contacts.some(({ part }) => part === "leftHand"));
  });

  test("prepareCrabWalk settles onto the hands and feet and travels to the point", () => {
    const crab = compileTimed(
      context,
      AutoMovieMotionHumanBase.prepareCrabWalk({ to: { x: 0, y: 0, z: 0.5 } }),
    );
    const motion = requireMotionValue(crab);
    assert.ok(motion.end > 0, `${motion.end} s`);
    assert.ok(events(motion).includes("settled"), events(motion).join());
  });

  test("coast drifts weightlessly with its authored spin", () => {
    const floating = motionActionContext(body, {}, { base: { kind: "airborne" } });
    const timing = sequence<"drift">([{ name: "drift", length: 1, fixed: true }]);
    const coast = AutoMovieMotionHumanBase.coast({
      spin: { x: 0, y: 90, z: 0 },
    });
    const motion = requireMotionValue(compileOperand(floating, coast, timing));
    assert.equal(motion.ends?.kind, "airborne");
  });

  test("lower reaches a low point from standing and returns upright", () => {
    const timing = sequence<"down" | "deepest" | "up">([
      { name: "down", length: 0.5, fixed: true, event: false },
      { name: "deepest", length: 0.5, fixed: true, event: false },
      { name: "up", length: 0.5, fixed: true, event: false },
    ]);
    const lower = AutoMovieMotionHumanBase.lower({
      times: { start: "down", deepest: "deepest", end: "up" },
      goal: world({ x: 0, y: 0.1, z: 0.4 }),
    });
    const motion = requireMotionValue(compileOperand(context, lower, timing));
    assert.equal(motion.ends?.kind, "standing");
  });

  test("nestle slides a lying body to its partner's region", () => {
    const partner = motionActionContext(body, {}, { subject: "b" });
    const partnerContext = motionActionContext(body, {}, {
      partners: [
        {
          subject: "b",
          body,
          plan: {
            end: 1,
            events: [],
            contacts: [],
            posture: () => partner.entry.posture,
            base: { kind: "lying" },
          },
        },
      ],
    });
    const timing = sequence<"slide">([{ name: "slide", length: 1, fixed: true }]);
    const nestle = AutoMovieMotionHumanBase.nestle({
      partner: "b",
      region: "sternum",
      partnerRegion: "upperBack",
      start: "start",
      end: "end",
    });
    const motion = requireMotionValue(compileOperand(partnerContext, nestle, timing));
    assert.ok(motion.end > 0, `${motion.end} s`);
  });

  test("settle reaches a posture expressed in a live world frame", () => {
    const timing = sequence<"settle">([{ name: "settle", length: 1, fixed: true }]);
    const target = {
      ...context.entry.posture,
      root: { x: 0.2, y: context.entry.posture.root.y, z: 0 },
    };
    const settle = AutoMovieMotionHumanBase.settle({
      posture: target,
      frame: world(context.entry.posture.root),
      start: "start",
      end: "end",
    });
    const motion = requireMotionValue(compileOperand(context, settle, timing));
    assert.ok(Math.abs(rootAt(body, motion, context, motion.end).x - 0.2) <= 0.05);
  });

  test("slide glides on the soles until friction stops the body", () => {
    const timing = sequence<"slide">([{ name: "slide", length: 1, fixed: true }]);
    const motion = requireMotionValue(
      compileOperand(
        context,
        AutoMovieMotionHumanBase.slide({
          part: "soles",
          start: "start",
          end: "end",
          velocity: { x: 0, y: 0, z: 1 },
          friction: 0.5,
        }),
        timing,
      ),
    );
    const moved = rootAt(body, motion, context, motion.end).z - rootAt(body, motion, context, 0).z;
    assert.ok(moved > 0.1, `${moved} m`);
  });

  test("glide travels on worn runners and refuses an unsupported body-on glide", () => {
    const bodyRefusal = declined(
      compileOperand(
        context,
        AutoMovieMotionHumanBase.glide({
          on: {
            type: "body",
            part: "soles",
            start: "start",
            end: "end",
            velocity: { x: 0, y: 0, z: 1 },
            friction: 0.5,
          },
        }),
        sequence<"slide">([{ name: "slide", length: 1, fixed: true }]),
      ),
    );
    assert.equal(bodyRefusal.kind, "parameter");
    assert.equal(bodyRefusal.axis, "on.type");
    const runner = (side: "left" | "right") => ({
      subject: `${side}Runner`,
      frame: { position: { x: 0, y: 0, z: 0 }, rotation: identity },
      points: {},
      worn: { subject: "a", bone: `${side}Foot` as const, offset: { position: { x: 0, y: 0, z: 0 }, rotation: identity } },
      affordances: [
        {
          id: "site",
          kind: "socket" as const,
          frame: { translation: { x: 0, y: 0, z: 0 }, rotation: identity, scale: { x: 1, y: 1, z: 1 } },
          extent: null,
        },
      ],
    });
    const onRunners = motionActionContext(body, {}, { props: [runner("left"), runner("right")] });
    const timing = sequence<"slide">([{ name: "slide", length: 2, fixed: true }]);
    const motion = requireMotionValue(
      compileOperand(
        onRunners,
        AutoMovieMotionHumanBase.glide({
          on: {
            type: "runner",
            feet: {
              left: { type: "site", entity: "leftRunner", site: "site" },
              right: { type: "site", entity: "rightRunner", site: "site" },
            },
            path: [{ x: 0, y: 0, z: 0.8 }],
            speed: 0.5,
            start: "start",
            end: "end",
          },
        }),
        timing,
      ),
    );
    assert.equal(motion.ends?.kind, "standing");
    assert.ok(rootAt(body, motion, onRunners, motion.end).z > 0.5);
  });

  test("lap sits down onto a seated partner's lap and ends seated", () => {
    const partner = motionActionContext(body, {}, { subject: "b" });
    const partnerContext = motionActionContext(body, {}, {
      partners: [
        {
          subject: "b",
          body,
          plan: {
            end: 1,
            events: [],
            contacts: [],
            posture: () => partner.entry.posture,
            base: { kind: "seated" },
          },
        },
      ],
    });
    const timing = sequence<"forward" | "contact" | "seated">([
      { name: "forward", length: 0.5, fixed: true, event: false },
      { name: "contact", length: 0.5, fixed: true, event: false },
      { name: "seated", length: 0.5, fixed: true, event: false },
    ]);
    const lap = AutoMovieMotionHumanBase.lap<"forward" | "contact" | "seated">({
      partner: "b",
      times: { forward: "forward", contact: "contact", seated: "seated" },
    });
    const motion = requireMotionValue(compileOperand(partnerContext, lap, timing));
    assert.equal(motion.ends?.kind, "seated");
  });

  test("carEntry enters a car seat leg first on its own clock and ends seated", () => {
    const seat = seatOf(body);
    const entry = requireMotionValue(
      compileTimed(
        context,
        AutoMovieMotionHumanBase.carEntry({
          seat,
          approach: { type: "world", transform: { position: seat.at!, rotation: identity } },
          settling: 0.25, transfer: 1.8, swing: 1, hold: 0.5,
        }),
      ),
    );
    assert.equal(entry.ends?.kind, "seated");
    const quicker = requireMotionValue(
      compileTimed(
        context,
        AutoMovieMotionHumanBase.carEntry({
          seat,
          approach: { type: "world", transform: { position: seat.at!, rotation: identity } },
          settling: 0.25, transfer: 1.8, swing: 1, hold: 0.2,
        }),
      ),
    );
    assert.ok(entry.end > quicker.end, `${entry.end} s vs ${quicker.end} s`);
  });

  test("ride carries a seated body with a moving support", () => {
    const seat = seatOf(body);
    const cart: IAutoMovieMotionHumanProp = {
      subject: "cart",
      frame: { position: { x: 0, y: 0, z: 0 }, rotation: identity },
      points: { seat: { point: seat.at!, normal: { x: 0, y: 1, z: 0 } } },
      motion: (time: number) => ({
        position: { x: time * 0.5, y: 0, z: 0 },
        rotation: identity,
      }),
    };
    const riding = motionActionContext(
      body,
      {},
      {
        base: { kind: "seated", seat },
        posture: seatedPosture,
        supports: [
          { part: "seat", kind: "seat", support: { kind: "prop", subject: "cart", point: "seat" } },
        ],
        props: [cart],
      },
    );
    const timing = sequence<"ride">([{ name: "ride", length: 2, fixed: true }]);
    const motion = requireMotionValue(
      compileOperand(
        riding,
        AutoMovieMotionHumanBase.ride({
          site: { type: "site", entity: "cart", site: "seat" },
          posture: "seat",
          share: 0,
        }),
        timing,
      ),
    );
    const start = rootAt(body, motion, riding, 0).x;
    const end = rootAt(body, motion, riding, motion.end).x;
    assert.ok(end - start > 0.5, `${end - start} m`);
  });

  test("hang holds the entered hand grips, moves between stances, and refuses no stance", () => {
    const timing = sequence<"ready" | "move" | "shift">([
      { name: "ready", length: 0.2, fixed: true, event: false },
      { name: "move", length: 0.4, fixed: true, event: false },
      { name: "shift", length: 0.4, fixed: true },
    ]);
    const first = barHolds[0]!;
    const target = first.target;
    assert.equal(target.type, "offset");
    const shifted = {
      ...first,
      target: {
        ...target,
        transform: {
          ...target.transform,
          position: {
            ...target.transform.position,
            x: target.transform.position.x + 0.12,
          },
        },
      },
    };
    const motion = requireMotionValue(
      compileOperand(
        hanging,
        AutoMovieMotionHumanBase.hang({
          stances: [
            { time: "move", holds: barHolds },
            { time: "shift", holds: [shifted, barHolds[1]!] },
          ],
        }),
        timing,
      ),
    );
    assert.ok(motion.contacts.some(({ part, kind }) => part === "leftHand" && kind === "grip"));
    assert.ok(motion.contacts.some(({ part, kind }) => part === "rightHand" && kind === "grip"));
    const moved = rootAt(body, motion, hanging, motion.end);
    const started = rootAt(body, motion, hanging, 0);
    assert.ok(AutoMovieGeometryVector3.distance(moved, started) > 0.01);
    const refused = declined(
      compileOperand(hanging, AutoMovieMotionHumanBase.hang({ stances: [] }), timing),
    );
    assert.equal(refused.axis, "stances");
  });

  test("climb crosses a level rope and measureClimb times the course", () => {
    const route = {
      type: "line" as const,
      line: { type: "site" as const, entity: "rope", site: "bar" },
      along: 0.6,
    };
    const climb = AutoMovieMotionHumanBase.climb({
      route,
      start: "start",
      end: "end",
    });
    const timing = sequence<"go">([{ name: "go", length: 12, fixed: true }]);
    const motion = requireMotionValue(compileOperand(ropeContext, climb, timing));
    assert.ok(motion.contacts.some(({ part, kind }) => part === "leftHand" && kind === "grip"));
    assert.ok(events(motion).some((name) => name.startsWith("move")), events(motion).join());
    const measuredTiming = sequence<"go">([
      { name: "go", length: AutoMovieMotionHumanBase.measureClimb(climb), fixed: true },
    ]);
    const measured = requireMotionValue(compileOperand(ropeContext, climb, measuredTiming));
    assert.ok(measured.end > 0, `${measured.end} s`);
  });

  test("prepareRopeTraverse returns a timed traverse over the rope's bar", () => {
    const timed = AutoMovieMotionHumanBase.prepareRopeTraverse({
      kind: "traverse",
      rope: "rope",
      line: "bar",
      along: 0.6,
    });
    const motion = requireMotionValue(compileTimed(ropeContext, timed));
    assert.ok(motion.end > 0, `${motion.end} s`);
    assert.ok(motion.contacts.some(({ part, kind }) => part === "leftHand" && kind === "grip"));
  });

  test("swing swings from its grips, and measureSwing's span sizes a half period", () => {
    const swing = AutoMovieMotionHumanBase.swing({
      holds: barHolds,
      amplitude: 20,
      draw: "backward",
      start: "swing",
      end: "end",
    });
    const timing = sequence<"draw" | "swing">([
      { name: "draw", length: 0.5, fixed: true, event: false },
      { name: "swing", length: 2, fixed: true },
    ]);
    const motion = requireMotionValue(compileOperand(hanging, swing, timing));
    assert.equal(motion.ends?.kind, "hanging");
    assert.ok(events(motion).includes("bottom1"), events(motion).join());
    const half = AutoMovieMotionHumanBase.measureSwing(swing);
    const shortTiming = sequence<"draw" | "swing" | "back">([
      { name: "draw", length: 0.5, fixed: true, event: false },
      { name: "swing", length: half, fixed: true, event: false },
      { name: "back", length: half, fixed: true },
    ]);
    const swung = requireMotionValue(compileOperand(hanging, swing, shortTiming));
    const bottom1 = swung.events.find(({ name }) => name === "bottom1")!.time;
    const bottom2 = swung.events.find(({ name }) => name === "bottom2");
    assert.ok(bottom2 !== undefined, events(swung).join());
    assert.ok(Math.abs(swung.end - 0.5 - 2 * (bottom2.time - bottom1)) < 1e-6);
    const released = requireMotionValue(
      compileOperand(
        hanging,
        AutoMovieMotionHumanBase.swing({
          holds: barHolds,
          amplitude: 20,
          draw: "backward",
          release: true,
          start: "swing",
          end: "end",
        }),
        timing,
      ),
    );
    assert.equal(released.ends?.kind, "airborne");
    assert.ok(events(released).includes("release"), events(released).join());
    const refused = declined(
      compileOperand(
        hanging,
        AutoMovieMotionHumanBase.swing({
          holds: barHolds,
          amplitude: "giant",
          start: "swing",
          end: "end",
        }),
        timing,
      ),
    );
    assert.equal(refused.axis, "amplitude");
  });

  test("prepareSwing returns a there-and-back clock around the entered turning point", () => {
    const offset = (index: number): IAutoMovieVector3 => {
      const target = barHolds[index]!.target;
      return target.type === "offset" ? target.transform.position : { x: 0, y: 0, z: 0 };
    };
    const axis = AutoMovieGeometryVector3.normalize(
      AutoMovieGeometryVector3.subtract(offset(1), offset(0)),
    );
    function openingOf(contextToRead: IAutoMovieMotionHumanActionContext): number {
      const bones = body.poseResolution.resolveMap(
        AutoMovieMotionHumanPosture.prepareDisplay(body)(contextToRead.entry.posture),
      );
      const centre = AutoMovieCoreKinematics.prepareAutoMovieMassModel(body.massModel).pose(bones).centre;
      const pivot = AutoMovieGeometryVector3.add(bar.frame.position, offset(0));
      const relative = AutoMovieGeometryVector3.subtract(centre, pivot);
      const radial = AutoMovieGeometryVector3.subtract(
        relative,
        AutoMovieGeometryVector3.scale(axis, AutoMovieGeometryVector3.dot(relative, axis)),
      );
      return (Math.atan2(axis.z * radial.x - axis.x * radial.z, -radial.y) * 180) / Math.PI;
    }
    const opening = openingOf(hanging);
    const rotatedPosture = {
      ...hanging.entry.posture,
      rotation: {
        about: bar.frame.position,
        turn: AutoMovieGeometryQuaternion.prepareAxisAngle(axis)(20 - opening),
      },
    };
    const tilted = motionActionContext(body, {}, {
      posture: rotatedPosture,
      props: [bar],
      supports: hanging.entry.supports,
      base: { kind: "hanging" },
    });
    const tiltedOpening = Math.abs(openingOf(tilted));
    const timed = AutoMovieMotionHumanBase.prepareSwing({
      holds: barHolds,
      amplitude: tiltedOpening,
    });
    const motion = requireMotionValue(compileTimed(tilted, timed));
    assert.ok(events(motion).includes("bottom1"), events(motion).join());
    assert.ok(events(motion).includes("bottom2"), events(motion).join());
    const bottom1 = motion.events.find(({ name }) => name === "bottom1")!.time;
    const bottom2 = motion.events.find(({ name }) => name === "bottom2")!.time;
    assert.ok(Math.abs(motion.end - 2 * (bottom2 - bottom1)) < 1e-6);
    const mismatched = compileTimed(
      hanging,
      AutoMovieMotionHumanBase.prepareSwing({ holds: barHolds, amplitude: 20 }),
    );
    assert.ok(!mismatched.success);
    assert.equal(mismatched.errors[0]!.axis, "amplitude");
  });

  test("ropeTranslation moves a prop at its constant horizontal velocity", () => {
    const start = { x: 1, y: 0.5, z: 2 };
    const velocity = { x: 0.4, y: 0, z: -0.2 };
    const movement = AutoMovieMotionHumanBase.ropeTranslation({
      frame: { position: start, rotation: identity },
      velocity,
    });
    const rope: IAutoMovieMotionHumanProp = {
      subject: "rope",
      frame: { position: start, rotation: identity },
      points: {},
      movement,
    };
    const prepared = AutoMovieMotionHumanPerformance.prepare({
      seed: "rope-translation",
      performers: [{
        subject: "a",
        body,
        at: { x: 0, y: 0, z: 0 },
        yaw: 0,
        proficiency: { type: "level", level: "trained" },
      }],
      props: [rope],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        name: "stand",
        template: AutoMovieMotionHumanEveryday.stand,
        params: { hold: 2 },
      }).node,
    });
    if (!prepared.success) assert.fail(prepared.errors[0]!.reason);
    const at = prepared.value.prop("rope");
    for (const time of [0, 1, 2]) {
      const frame = at(time);
      assert.ok(Math.abs(frame.position.x - (start.x + velocity.x * time)) < 1e-9);
      assert.ok(Math.abs(frame.position.y - start.y) < 1e-9);
      assert.ok(Math.abs(frame.position.z - (start.z + velocity.z * time)) < 1e-9);
    }
  });

  test("lieOn lies on a bed's surface from its edge and rises again", () => {
    const model = requireArchetypeFixture(AutoMovieArchetypeBed.create({ kind: "single" }));
    const bed = AutoMovieMotionHumanObject.prop("bed", model, {
      at: { x: 0.8, y: 0, z: 0 },
      yaw: 0,
      fixed: true,
    });
    const edge = model.affordance("rightSide");
    const edgeFrame = {
      position: AutoMovieGeometryVector3.add(
        bed.frame.position,
        AutoMovieGeometryQuaternion.rotateVector(bed.frame.rotation, edge.frame.translation),
      ),
      rotation: AutoMovieGeometryQuaternion.multiply(bed.frame.rotation, edge.frame.rotation),
    };
    const outward = AutoMovieGeometryQuaternion.rotateVector(edgeFrame.rotation, { x: 0, y: 0, z: 1 });
    const entry = AutoMovieGeometryVector3.add(
      edgeFrame.position,
      AutoMovieGeometryVector3.scale(outward, body.measure.ankleHeight),
    );
    const yaw = (Math.atan2(outward.x, outward.z) * 180) / Math.PI;
    const seat: IAutoMovieMotionHumanSeated.ISeat = {
      at: edgeFrame.position,
      yaw,
      carrier: bed.subject,
      point: edge.id,
      workingSeat: true,
      ...(edge.depth === undefined ? {} : { depth: edge.depth }),
    };
    const prepared = AutoMovieMotionHumanPerformance.prepare({
      seed: "lie-on-surface",
      performers: [{
        subject: "a",
        body,
        at: { ...entry, y: 0 },
        yaw,
        proficiency: { type: "level", level: "trained" },
      }],
      props: [bed],
      composition: AutoMovieMotionHumanChain.subject("a")
        .play({
          name: "sit",
          template: AutoMovieMotionHumanSeatedTransitions.sit,
          params: { seat, hold: 0 },
        })
        .play({
          name: "lieOn",
          template: AutoMovieMotionHumanFloor.lieOnSurface,
          params: { prop: bed.subject, edge: edge.id, position: "supine", hold: 0.5 },
        })
        .play({
          name: "sitUp",
          template: AutoMovieMotionHumanFloor.lieOnSurface,
          params: { prop: bed.subject, edge: edge.id, position: "supine", hold: 0, rise: true },
        })
        .play({
          name: "lieOnLateral",
          template: AutoMovieMotionHumanFloor.lieOnSurface,
          params: { prop: bed.subject, edge: edge.id, position: "lateral", hold: 0 },
        }).node,
    });
    if (!prepared.success) assert.fail(prepared.errors.map(({ reason }) => reason).join("\n"));
    const segments = prepared.value.segments("a");
    const lie = segments.find(({ name }) => name === "lieOn")!;
    const sitUp = segments.find(({ name }) => name === "sitUp")!;
    const lateral = segments.find(({ name }) => name === "lieOnLateral")!;
    assert.equal(lie.motion.ends?.kind, "lying");
    assert.equal(sitUp.motion.ends?.kind, "seated");
    assert.equal(lateral.motion.ends?.kind, "lying");
  });
});

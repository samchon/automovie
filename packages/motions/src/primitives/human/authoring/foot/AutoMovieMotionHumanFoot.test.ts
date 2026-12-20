import { AutoMovieCoreFilmTolerance, AutoMovieCoreKinematics } from "@automovie/core";
import { AutoMovieGeometryBoneIndex } from "@automovie/geometry";
import { nclose, vclose } from "@automovie/config";

import type {
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanTemplate,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import {
  AutoMovieMotionCompiler,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanFoot,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanSeatedTransitions,
  AutoMovieMotionHumanVerdicts,
} from "../../../../index";
import { humanFixtureBody } from "../../../../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../../../../internal/test/motions/motionActionContext";
import { requireMotionValue } from "../../../../internal/test/motions/requireMotionValue";

let body: IAutoMovieMotionHumanBody;

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

function world(
  position: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion = IDENTITY,
): IAutoMovieMotionFrameTargetWorld {
  return {
    type: "world",
    transform: { position, rotation },
  };
}

type Sequence<Instant extends string> = IAutoMovieMotionHumanPhases.ISequence<Instant>;

const sequence = <Instant extends string>(
  phases: readonly IAutoMovieMotionHumanPhases.IPhase<Instant>[],
): Sequence<Instant> => ({ phases });

type PartResult = IAutoMovieResult<
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPrepared | null
>;

const partPrograms: Map<string, ReturnType<typeof AutoMovieMotionCompiler.human<string>>> = new Map();

function partProgram(
  operation: IAutoMovieMotionHumanOperand["type"],
): ReturnType<typeof AutoMovieMotionCompiler.human<string>> {
  let program = partPrograms.get(operation);
  if (program === undefined) {
    program = AutoMovieMotionCompiler.human<string>({
      type: "human",
      timing: { type: "input" },
      base: { type: "entered", props: {} },
      parts: [{ type: "input", operation, index: 0 }],
      policy: {},
    });
    partPrograms.set(operation, program);
  }
  return program;
}

function compilePart<Instant extends string>(
  operation: IAutoMovieMotionHumanOperand<Instant | "start" | "end">,
  phases: readonly IAutoMovieMotionHumanPhases.IPhase<Instant>[],
  options: motionActionContext.IOptions = {},
): { context: IAutoMovieMotionHumanActionContext; result: PartResult } {
  const context = motionActionContext(body, {}, options);
  const result = partProgram(operation.type)(context, {
    timing: sequence(phases),
    operands: [operation],
  });
  return { context, result };
}

function compileSupport<Instant extends string>(
  operation: ReturnType<typeof AutoMovieMotionHumanBase.support<Instant>>,
  phases: readonly IAutoMovieMotionHumanPhases.IPhase<Instant>[],
): { context: IAutoMovieMotionHumanActionContext; result: PartResult } {
  const context = motionActionContext(body, {});
  const program = AutoMovieMotionCompiler.human<string>({
    type: "human",
    timing: { type: "input" },
    base: { type: "input", operation: "support", index: 0 },
    parts: [],
    policy: {},
  });
  const result = program(context, {
    timing: sequence(phases),
    operands: [operation as IAutoMovieMotionHumanOperand<string>],
  });
  return { context, result };
}

function bonesAt(
  context: IAutoMovieMotionHumanActionContext,
  motion: IAutoMovieMotionHumanPrepared,
  time: number,
): IAutoMovieResolvedBones {
  const inputs = motion.inputs.map(({ target }) =>
    AutoMovieMotionHumanFrame.prepareSample(context, { target }),
  );
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const posture = read(
    time,
    inputs.map((input) => requireMotionValue(input(time))),
    undefined,
    context.entry.posture,
  );
  return body.poseResolution.resolveMap(display(posture));
}

function socketAt(
  bones: IAutoMovieResolvedBones,
  name: keyof IAutoMovieMotionHumanBody["surfaces"]["sockets"],
): IAutoMovieVector3 {
  const frame = body.surfaces.sockets[name];
  return AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(frame)(
    bones[AutoMovieGeometryBoneIndex[frame.bone]]!,
  );
}

function footContact(
  motion: IAutoMovieMotionHumanPrepared,
  part: "leftFoot" | "rightFoot",
  kind: IAutoMovieMotionHumanPreparedContact["kind"],
): IAutoMovieMotionHumanPreparedContact | undefined {
  return motion.contacts.find(
    (contact) => contact.part === part && contact.kind === kind,
  );
}

function assertSharedLaws<Phase extends string>(
  operation: IAutoMovieMotionHumanOperand<Phase | "start" | "end">,
  phases: readonly IAutoMovieMotionHumanPhases.IPhase<Phase>[],
  options: { base?: boolean; props?: readonly IAutoMovieMotionHumanProp[] } = {},
): void {
  const template: IAutoMovieMotionHumanTemplate<object> = (context) => {
    const program = AutoMovieMotionCompiler.human<Phase>({
      type: "human",
      timing: { type: "input" },
      base:
        options.base === true
          ? { type: "input", operation: operation.type, index: 0 }
          : { type: "entered", props: {} },
      parts:
        options.base === true
          ? []
          : [{ type: "input", operation: operation.type, index: 0 }],
      policy: {},
    });
    return program(context, {
      timing: sequence(phases),
      operands: [operation],
    });
  };
  const input: IAutoMovieMotionHumanPerformance.IInput = {
    seed: "shared-laws",
    performers: [
      {
        subject: "a",
        body,
        at: { x: 0, y: 0, z: 0 },
        yaw: 0,
        proficiency: { type: "level", level: "trained" },
      },
    ],
    ...(options.props === undefined ? {} : { props: [...options.props] }),
    composition: AutoMovieMotionHumanChain.subject("a").play({
      name: "hold",
      template,
      params: {},
    }).node,
  };
  const prepared = AutoMovieMotionHumanPerformance.prepare(input);
  if (!prepared.success)
    throw new Error(
      prepared.errors.map(({ path, reason }) => `${path}: ${reason}`).join("\n"),
    );
  const report = AutoMovieMotionHumanVerdicts.read(prepared.value);
  assert.ok(report.clean, AutoMovieMotionHumanVerdicts.describe(report));
  const again = AutoMovieMotionHumanPerformance.prepare(input);
  if (!again.success) throw new Error("the repeated preparation was refused");
  for (const share of [0, 0.25, 0.5, 0.75, 1]) {
    const time: number = prepared.value.end * share;
    assert.deepEqual(
      prepared.value.pose("a")(time),
      again.value.pose("a")(time),
      `deterministic pose at ${time} s`,
    );
  }
}

beforeAll(async () => {
  body = await humanFixtureBody("m-average");
});

describe("AutoMovieMotionHumanFoot declarations", () => {
  test("plant holds the chosen bearing point on its target and refuses an unreachable target", () => {
    const phases = [{ name: "hold", length: 1, fixed: true }] as const;
    const entry = motionActionContext(body, {});
    const entryBones = body.poseResolution.resolveMap(
      AutoMovieMotionHumanPosture.prepareDisplay(body)(entry.entry.posture),
    );
    const ball = socketAt(entryBones, "ballLeft");
    const target: IAutoMovieVector3 = {
      x: ball.x,
      y: ball.y + 0.08,
      z: ball.z + 0.12,
    };
    const planted = compilePart(
      AutoMovieMotionHumanFoot.plant({
        side: "left",
        target: world(target),
        point: "ball",
        start: "start",
        end: "end",
        fall: 0,
      }),
      phases,
    );
    const motion = requireMotionValue(planted.result);
    const contact = footContact(motion, "leftFoot", "plant");
    assert.ok(contact);
    assert.equal(contact.start, 0);
    assert.equal(contact.end, 1);
    vclose(
      socketAt(bonesAt(planted.context, motion, 0.6), "ballLeft"),
      target,
      AutoMovieCoreFilmTolerance.SITE,
    );
    assertSharedLaws(
      AutoMovieMotionHumanFoot.plant({
        side: "left",
        target: world(
          ball,
          entryBones[AutoMovieGeometryBoneIndex.leftFoot]!.worldRotation,
        ),
        point: "ball",
        start: "start",
        end: "end",
        fall: 0,
      }),
      phases,
    );

    const heelTarget: IAutoMovieVector3 = {
      ...socketAt(entryBones, "heelLeft"),
      y: socketAt(entryBones, "heelLeft").y + 0.04,
    };
    const heeled = compilePart(
      AutoMovieMotionHumanFoot.plant({
        side: "right",
        target: world(heelTarget),
        point: "heel",
        start: "start",
        end: "end",
      }),
      phases,
    );
    const heelMotion = requireMotionValue(heeled.result);
    vclose(
      socketAt(bonesAt(heeled.context, heelMotion, 0.5), "heelRight"),
      heelTarget,
      AutoMovieCoreFilmTolerance.SITE,
    );

    const refused = compilePart(
      AutoMovieMotionHumanFoot.plant({
        side: "left",
        target: world({ x: 0, y: 2, z: 5 }),
        start: "start",
        end: "end",
      }),
      phases,
    );
    assert.ok(!refused.result.success);
    const finding = refused.result.errors[0]!;
    assert.equal(finding.kind, "reach");
    assert.equal(finding.axis, "target");
  });

  test("keep holds a standing foot until its leaving instant", () => {
    const phases = [{ name: "hold", length: 1, fixed: true }] as const;
    const { context, result } = compilePart(
      AutoMovieMotionHumanFoot.keep({
        side: "left",
        end: "end",
      }),
      phases,
    );
    const motion = requireMotionValue(result);
    const contact = footContact(motion, "leftFoot", "plant");
    assert.ok(contact);
    assert.equal(contact.start, 0);
    assert.equal(contact.end, 1);
    const entryBones = body.poseResolution.resolveMap(
      AutoMovieMotionHumanPosture.prepareDisplay(body)(context.entry.posture),
    );
    vclose(
      socketAt(bonesAt(context, motion, 0.7), "soleLeft"),
      socketAt(entryBones, "soleLeft"),
      AutoMovieCoreFilmTolerance.SITE,
    );
  });

  test("rock raises the heel to its angle and returns flat with the ball fixed", () => {
    const phases = [
      { name: "rise", length: 0.4, fixed: true, event: false },
      { name: "peak", length: 0.2, fixed: true, event: false },
      { name: "fall", length: 0.4, fixed: true },
    ] as const;
    const { context, result } = compilePart(
      AutoMovieMotionHumanFoot.rock({
        side: "left",
        point: "ball",
        angle: 15,
        start: "start",
        peak: "peak",
        holdEnd: "fall",
        end: "end",
      }),
      phases,
    );
    const motion = requireMotionValue(result);
    const contact = footContact(motion, "leftFoot", "plant");
    assert.ok(contact);
    assert.equal(contact.start, 0);
    assert.equal(contact.end, 1);
    const entryBones = bonesAt(context, motion, 0);
    const ball = socketAt(entryBones, "ballLeft");
    const heel = socketAt(entryBones, "heelLeft");
    const peak = bonesAt(context, motion, 0.5);
    vclose(socketAt(peak, "ballLeft"), ball, AutoMovieCoreFilmTolerance.SITE);
    assert.ok(socketAt(peak, "heelLeft").y > heel.y + 0.005);
    const flat = bonesAt(context, motion, 1);
    assert.ok(Math.abs(socketAt(flat, "heelLeft").y - heel.y) < 0.01);
    assertSharedLaws(
      AutoMovieMotionHumanFoot.rock({
        side: "left",
        point: "ball",
        angle: 15,
        start: "start",
        peak: "peak",
        holdEnd: "fall",
        end: "end",
      }),
      phases,
    );

    const toes = AutoMovieMotionHumanFoot.rock({
      side: "left",
      point: "heel",
      angle: 15,
      start: "start",
      peak: "peak",
      end: "end",
    });
    const toeMotion = requireMotionValue(compilePart(toes, phases).result);
    const toeEntry = socketAt(bonesAt(context, toeMotion, 0), "heelLeft");
    const toePeak = socketAt(bonesAt(context, toeMotion, 0.5), "toeLeft");
    const toeBase = socketAt(entryBones, "toeLeft");
    vclose(socketAt(bonesAt(context, toeMotion, 0.5), "heelLeft"), toeEntry, AutoMovieCoreFilmTolerance.SITE);
    assert.ok(toePeak.y > toeBase.y);

    const refused = compilePart(
      AutoMovieMotionHumanFoot.rock({
        side: "left",
        point: "ball",
        angle: 120,
        start: "start",
        peak: "peak",
        end: "end",
      }),
      phases,
    );
    assert.ok(!refused.result.success);
    assert.equal(refused.result.errors[0]?.kind, "parameter");
    assert.equal(refused.result.errors[0]?.axis, "angle");
  });

  test("pivot turns about the ball through yaw and heel and undoes at back", () => {
    const phases = [
      { name: "turn", length: 0.6, fixed: true, event: false },
      { name: "back", length: 0.4, fixed: true },
    ] as const;
    const { context, result } = compilePart(
      AutoMovieMotionHumanFoot.pivot({
        side: "left",
        point: "ball",
        yaw: 20,
        heel: 10,
        start: "start",
        end: "back",
        back: "end",
      }),
      phases,
    );
    const motion = requireMotionValue(result);
    const contact = footContact(motion, "leftFoot", "plant");
    assert.ok(contact);
    const entryBones = bonesAt(context, motion, 0);
    const entryFoot = entryBones[AutoMovieGeometryBoneIndex.leftFoot]!;
    const ball = socketAt(entryBones, "ballLeft");
    const heel = socketAt(entryBones, "heelLeft");
    const turned = bonesAt(context, motion, 0.6);
    vclose(socketAt(turned, "ballLeft"), ball, AutoMovieCoreFilmTolerance.SITE);
    const heading = AutoMovieMotionHumanFrame.heading(
      turned[AutoMovieGeometryBoneIndex.leftFoot]!.worldRotation,
    );
    const startHeading = AutoMovieMotionHumanFrame.heading(entryFoot.worldRotation);
    assert.ok(nclose(heading - startHeading, 20, 2), `${heading - startHeading} deg`);
    assert.ok(socketAt(turned, "heelLeft").y > heel.y + 0.005);
    const back = bonesAt(context, motion, 1);
    const backHeading = AutoMovieMotionHumanFrame.heading(
      back[AutoMovieGeometryBoneIndex.leftFoot]!.worldRotation,
    );
    assert.ok(nclose(backHeading, startHeading, 2), `${backHeading} deg`);
    assert.ok(Math.abs(socketAt(back, "heelLeft").y - heel.y) < 0.01);
    assertSharedLaws(
      AutoMovieMotionHumanFoot.pivot({
        side: "left",
        point: "ball",
        yaw: 20,
        heel: 10,
        start: "start",
        end: "back",
        back: "end",
      }),
      phases,
    );

    const refused = compilePart(
      AutoMovieMotionHumanFoot.pivot({
        side: "left",
        point: "ball",
        yaw: 180,
        start: "start",
        end: "back",
      }),
      phases,
    );
    assert.ok(!refused.result.success);
    assert.equal(refused.result.errors[0]?.kind, "parameter");
    assert.equal(refused.result.errors[0]?.axis, "yaw");
  });

  test("pedal presses and releases its plate through the authored strokes", () => {
    const phases = [
      { name: "play", length: 2, fixed: true, event: false },
      { name: "release", length: 0.5, fixed: true, event: false },
    ] as const;
    const piano: IAutoMovieMotionHumanProp = {
      subject: "piano",
      fixed: true,
      frame: {
        position: { x: 0, y: 0.05, z: 0.35 },
        rotation: IDENTITY,
      },
      points: {
        pedal: { point: { x: 0, y: 0, z: 0 }, normal: { x: 0, y: 1, z: 0 } },
      },
    };
    const { result } = compilePart(
      AutoMovieMotionHumanFoot.pedal({
        side: "right",
        target: { type: "site", entity: "piano", site: "pedal" },
        articulation: "pedal",
        presses: [
          { start: 0.3, end: 1.0 },
          { start: 1.3, end: 1.8 },
        ],
      }),
      phases,
      { props: [piano] },
    );
    const motion = requireMotionValue(result);
    assert.deepEqual(
      motion.events.map(({ name }) => name),
      ["down1", "up1", "down2", "up2"],
    );
  });

  test("slide moves the standing foot along its support and stops it there", () => {
    const phases = [
      { name: "move", length: 0.6, fixed: true, event: false },
      { name: "stop", length: 0.4, fixed: true },
    ] as const;
    const { context, result } = compilePart(
      AutoMovieMotionHumanFoot.slide({
        side: "left",
        start: "start",
        end: "stop",
        along: { x: 0, y: 0, z: 0.08 },
        part: "sole",
      }),
      phases,
    );
    const motion = requireMotionValue(result);
    const entryBones = bonesAt(context, motion, 0);
    const start = socketAt(entryBones, "soleLeft");
    const stopped = socketAt(bonesAt(context, motion, 0.6), "soleLeft");
    const held = socketAt(bonesAt(context, motion, 1), "soleLeft");
    assert.ok(nclose(stopped.z - start.z, 0.08, 0.02), `${stopped.z - start.z} m`);
    assert.ok(Math.abs(stopped.x - start.x) < 0.02);
    vclose(held, stopped, AutoMovieCoreFilmTolerance.SITE);
    const bear = motion.contacts.find(
      (contact) => contact.part === "leftFoot" && contact.kind === "bear",
    );
    assert.ok(bear);
    assert.equal(bear.start, 0);
    assert.ok(nclose(bear.end, 0.6, 1e-9));
    const plant = footContact(motion, "leftFoot", "plant");
    assert.ok(plant);
    assert.ok(nclose(plant.start, 0.6, 1e-9));
    assertSharedLaws(
      AutoMovieMotionHumanFoot.slide({
        side: "left",
        start: "start",
        end: "stop",
        along: { x: 0, y: 0, z: 0.08 },
        part: "sole",
      }),
      phases,
    );

    const refused = compilePart(
      AutoMovieMotionHumanFoot.slide({
        side: "left",
        start: "start",
        end: "stop",
        along: { x: 0, y: 0.05, z: 0.15 },
      }),
      phases,
    );
    assert.ok(!refused.result.success);
    assert.equal(refused.result.errors[0]?.kind, "parameter");
    assert.equal(refused.result.errors[0]?.axis, "along");
  });

  test("bounce rocks a seated foot's heel on its beat and refuses a standing entry", () => {
    const phases = [
      { name: "beat", length: 0.8, fixed: true, event: false },
      { name: "settle", length: 0.2, fixed: true, event: false },
    ] as const;
    const options: motionActionContext.IOptions = { base: { kind: "seated" } };
    const { context, result } = compilePart(
      AutoMovieMotionHumanFoot.bounce({
        side: "left",
        count: 2,
        angle: 10,
        start: "start",
        end: "end",
      }),
      phases,
      options,
    );
    const motion = requireMotionValue(result);
    assert.deepEqual(
      motion.events.map(({ name }) => name),
      ["heelPeak", "heelDown"],
    );
    const entryBones = bonesAt(context, motion, 0);
    const ball = socketAt(entryBones, "ballLeft");
    const heel = socketAt(entryBones, "heelLeft");
    const firstPeak = bonesAt(context, motion, 0.25);
    vclose(socketAt(firstPeak, "ballLeft"), ball, AutoMovieCoreFilmTolerance.SITE);
    assert.ok(socketAt(firstPeak, "heelLeft").y > heel.y + 0.005);
    const down = socketAt(bonesAt(context, motion, 0.5), "heelLeft");
    assert.ok(Math.abs(down.y - heel.y) < 0.01);

    const rate = compilePart(
      AutoMovieMotionHumanFoot.bounce({
        side: "right",
        rate: 2.5,
        lift: 0.015,
        start: "start",
        end: "end",
      }),
      phases,
      options,
    );
    const rateMotion = requireMotionValue(rate.result);
    assert.ok(
      socketAt(bonesAt(rate.context, rateMotion, 0.2), "heelRight").y >
        socketAt(bonesAt(rate.context, rateMotion, 0), "heelRight").y + 0.003,
    );

    const refused = compilePart(
      AutoMovieMotionHumanFoot.bounce({
        side: "left",
        count: 2,
        angle: 10,
        start: "start",
        end: "end",
      }),
      phases,
    );
    assert.ok(!refused.result.success);
    const finding = refused.result.errors[0]!;
    assert.equal(finding.kind, "base");
    assert.equal(finding.axis, "base");

    const bounce = AutoMovieMotionHumanFoot.bounce<"start" | "end">({
      side: "left",
      count: 2,
      angle: 10,
      start: "start",
      end: "end",
    });
    const template: IAutoMovieMotionHumanTemplate<object> = (templateContext) => {
      const program = AutoMovieMotionCompiler.human<"beat" | "settle">({
        type: "human",
        timing: { type: "input" },
        base: { type: "entered", props: {} },
        parts: [{ type: "input", operation: "footBounce", index: 0 }],
        policy: {},
      });
      return program(templateContext, {
        timing: sequence(phases),
        operands: [bounce],
      });
    };
    const seat = {
      at: {
        x: 0,
        y: body.measure.ankleHeight + body.measure.shank - body.measure.thighRadius,
        z: body.rest[AutoMovieGeometryBoneIndex.leftFoot]!.z - 0.1,
      },
      yaw: 0,
      depth: 0.45,
    };
    const input: IAutoMovieMotionHumanPerformance.IInput = {
      seed: "bounce-laws",
      performers: [
        {
          subject: "a",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      composition: AutoMovieMotionHumanChain.subject("a")
        .play({
          name: "sit",
          template: AutoMovieMotionHumanSeatedTransitions.sit,
          params: { seat },
        })
        .play({ name: "hold", template, params: {} }).node,
    };
    const prepared = AutoMovieMotionHumanPerformance.prepare(input);
    if (!prepared.success)
      throw new Error(
        prepared.errors.map(({ path, reason }) => `${path}: ${reason}`).join("\n"),
      );
    const report: ReturnType<typeof AutoMovieMotionHumanVerdicts.read> =
      AutoMovieMotionHumanVerdicts.read(prepared.value);
    assert.ok(report.clean, AutoMovieMotionHumanVerdicts.describe(report));
    const again = AutoMovieMotionHumanPerformance.prepare(input);
    if (!again.success) throw new Error("the repeated preparation was refused");
    for (const share of [0, 0.25, 0.5, 0.75, 1]) {
      const time: number = prepared.value.end * share;
      assert.deepEqual(
        prepared.value.pose("a")(time),
        again.value.pose("a")(time),
        `deterministic pose at ${time} s`,
      );
    }
  });

  test("entryContact names a foot and bearing point for a support", () => {
    const phases = [{ name: "hold", length: 0.5, fixed: true }] as const;
    const operation = AutoMovieMotionHumanBase.support({
      contacts: [
        {
          ...AutoMovieMotionHumanFoot.entryContact("left", "ball"),
          start: "start",
          end: "end",
        },
        {
          ...AutoMovieMotionHumanFoot.entryContact("right"),
          start: "start",
          end: "end",
        },
      ],
    });
    const { result } = compileSupport(operation, phases);
    const motion = requireMotionValue(result);
    const parts = motion.contacts.map(({ part }) => part).sort();
    assert.deepEqual(parts, ["leftFoot", "rightFoot"]);
    const left = footContact(motion, "leftFoot", "plant");
    const right = footContact(motion, "rightFoot", "plant");
    assert.ok(left);
    assert.ok(right);
    assert.equal(left.socket, "ball");
    assert.notEqual(right.socket, "ball");
    assertSharedLaws(operation, phases, { base: true });
  });

  test("pattern lays the lead footfall with its clearance", () => {
    const phases = [
      { name: "leave", length: 0.4, fixed: true, event: false },
      { name: "land", length: 0.4, fixed: true, event: false },
      { name: "hold", length: 0.2, fixed: true },
    ] as const;
    const step = (clearance: number, lead: "left" | "right") =>
      AutoMovieMotionHumanFoot.pattern({
        lead,
        pattern: [[true, 0, 0.5]],
        windows: [{ leave: "leave", time: "land" }],
        clearance,
      });
    const compile = (clearance: number, lead: "left" | "right") => {
      const context = motionActionContext(body, {});
      const operation = AutoMovieMotionHumanBase.footwork({
        start: "start",
        end: "end",
        ...step(clearance, lead),
      });
      const program = AutoMovieMotionCompiler.human<string>({
        type: "human",
        timing: { type: "input" },
        base: { type: "input", operation: "footwork", index: 0 },
        parts: [],
        policy: {},
      });
      const result: PartResult = program(context, {
        timing: sequence(phases),
        operands: [operation as IAutoMovieMotionHumanOperand<string>],
      });
      return { context, result };
    };
    const low = compile(0.02, "left");
    const lowMotion = requireMotionValue(low.result);
    const entryBones = bonesAt(low.context, lowMotion, 0);
    const leadStart = socketAt(entryBones, "soleLeft");
    const trailStart = socketAt(entryBones, "soleRight");
    const mid = socketAt(bonesAt(low.context, lowMotion, 0.2), "soleLeft");
    const landed = socketAt(bonesAt(low.context, lowMotion, 0.8), "soleLeft");
    assert.ok(mid.y > leadStart.y + 0.005);
    assert.ok(landed.z > leadStart.z + 0.05);
    vclose(socketAt(bonesAt(low.context, lowMotion, 0.8), "soleRight"), trailStart, AutoMovieCoreFilmTolerance.SITE);
    assertSharedLaws(
      AutoMovieMotionHumanBase.footwork({
        start: "start",
        end: "end",
        ...step(0.02, "left"),
      }),
      phases,
      { base: true },
    );

    const high = compile(0.08, "right");
    const highMotion = requireMotionValue(high.result);
    const highMid = socketAt(bonesAt(high.context, highMotion, 0.2), "soleRight");
    const highEntry = socketAt(bonesAt(high.context, highMotion, 0), "soleRight");
    const lowRight = compile(0.02, "right");
    const lowRightMotion = requireMotionValue(lowRight.result);
    const lowRightMid = socketAt(bonesAt(lowRight.context, lowRightMotion, 0.2), "soleRight");
    assert.ok(
      highMid.y - highEntry.y > lowRightMid.y - highEntry.y + 0.02,
      `high clearance ${highMid.y - highEntry.y} m vs low ${lowRightMid.y - highEntry.y} m`,
    );
  });
});

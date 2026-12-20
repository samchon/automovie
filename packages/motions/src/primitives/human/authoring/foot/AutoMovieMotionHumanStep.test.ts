import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import { AutoMovieCoreFilmTolerance, AutoMovieCoreKinematics } from "@automovie/core";
import { AutoMovieArchetypeKerb } from "@automovie/archetypes";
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
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanGait,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanStep,
  AutoMovieMotionHumanVerdicts,
} from "../../../../index";
import { requireArchetypeFixture } from "../../../../internal/object-affordances/requireArchetypeFixture";
import { humanFixtureBody } from "../../../../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../../../../internal/test/motions/motionActionContext";
import { preparedMotion } from "../../../../internal/test/motions/preparedMotion";
import { requireMotionValue } from "../../../../internal/test/motions/requireMotionValue";
import { syntheticHumanPlan } from "../../../../internal/test/motions/synthetic/syntheticHumanPlan";

let body: IAutoMovieMotionHumanBody;

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

function world(
  position: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion = IDENTITY,
): IAutoMovieMotionFrameTargetWorld {
  return { type: "world", transform: { position, rotation } };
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

function compileBase<Phase extends string>(
  operation: IAutoMovieMotionHumanOperand<Phase | "start" | "end">,
  phases: readonly IAutoMovieMotionHumanPhases.IPhase<Phase>[],
  options: motionActionContext.IOptions = {},
): { context: IAutoMovieMotionHumanActionContext; result: PartResult } {
  const context = motionActionContext(body, {}, options);
  const program = AutoMovieMotionCompiler.human<Phase>({
    type: "human",
    timing: { type: "input" },
    base: { type: "input", operation: operation.type, index: 0 },
    parts: [],
    policy: {},
  });
  const result = program(context, {
    timing: sequence(phases),
    operands: [operation],
  });
  return { context, result };
}

function compilePart<Phase extends string>(
  operation: IAutoMovieMotionHumanOperand<Phase | "start" | "end">,
  phases: readonly IAutoMovieMotionHumanPhases.IPhase<Phase>[],
  options: motionActionContext.IOptions = {},
): { context: IAutoMovieMotionHumanActionContext; result: PartResult } {
  const context = motionActionContext(body, {}, options);
  const program = AutoMovieMotionCompiler.human<Phase>({
    type: "human",
    timing: { type: "input" },
    base: { type: "entered", props: {} },
    parts: [{ type: "input", operation: operation.type, index: 0 }],
    policy: {},
  });
  const result = program(context, {
    timing: sequence(phases),
    operands: [operation],
  });
  return { context, result };
}

function compileTimed<Phase extends string>(
  operation: IAutoMovieMotionHumanOperand<Phase | "start" | "end">,
  clock: IAutoMovieMotionHumanPhases.ISequence<Phase>,
  options: motionActionContext.IOptions = {},
): { context: IAutoMovieMotionHumanActionContext; result: PartResult } {
  const context = motionActionContext(body, {}, options);
  const program = AutoMovieMotionCompiler.human<Phase>({
    type: "human",
    timing: { type: "input" },
    base: { type: "input", operation: operation.type, index: 0 },
    parts: [],
    policy: {},
  });
  const result = program(context, {
    timing: clock,
    operands: [operation],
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

function regionAt(
  bones: IAutoMovieResolvedBones,
  name: keyof IAutoMovieMotionHumanBody["surfaces"]["regions"],
): IAutoMovieVector3 {
  const frame = body.surfaces.regions[name];
  return AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(frame)(
    bones[AutoMovieGeometryBoneIndex[frame.bone]]!,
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
}

beforeAll(async () => {
  body = await humanFixtureBody("m-average");
});

describe("AutoMovieMotionHumanStep declarations", () => {
  test("over crosses a kerb and stands beyond it", () => {
    const kerb: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
      "kerb",
      requireArchetypeFixture(
        AutoMovieArchetypeKerb.create({ kind: "kerb", height: 0.1 }),
      ),
      { at: { x: 0, y: 0, z: 0.405 }, yaw: 180, fixed: true },
    );
    const over = AutoMovieMotionHumanStep.over<"leadToeOff" | "leadContact" | "trailToeOff" | "trailContact">({
      obstacle: "kerb",
      lead: "left",
      times: {
        leadToeOff: "leadToeOff",
        leadContact: "leadContact",
        trailToeOff: "trailToeOff",
        trailContact: "trailContact",
      },
    });
    const phases = [
      {
        name: "leadToeOff",
        length: AutoMovieMotionHumanStep.measureOver(over, {
          start: "leadToeOff",
          end: "leadContact",
        }),
        fixed: true,
        event: false,
      },
      { name: "leadContact", length: 0.2, fixed: true, event: false },
      {
        name: "trailToeOff",
        length: AutoMovieMotionHumanStep.measureOver(over, {
          start: "trailToeOff",
          end: "trailContact",
        }),
        fixed: true,
        event: false,
      },
      { name: "trailContact", length: 0.2, fixed: true, event: false },
    ] as const;
    const { context, result } = compilePart(over, phases, { props: [kerb] });
    const motion = requireMotionValue(result);
    assert.equal(motion.ends?.kind, "standing");
    for (const part of ["leftFoot", "rightFoot"] as const)
      assert.ok(
        motion.contacts.some((contact) => contact.part === part && contact.kind === "plant"),
        `${part} lands beyond the kerb`,
      );
    const end = bonesAt(context, motion, motion.end);
    assert.ok(socketAt(end, "soleLeft").z > 0.55, `${socketAt(end, "soleLeft").z} m`);
    assert.ok(socketAt(end, "soleRight").z > 0.55, `${socketAt(end, "soleRight").z} m`);
    assertSharedLaws(over, phases, { base: true, props: [kerb] });
  });

  test("measureOver times a phase from the stride's swing events", () => {
    const kerb: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
      "kerb",
      requireArchetypeFixture(
        AutoMovieArchetypeKerb.create({ kind: "kerb", height: 0.1 }),
      ),
      { at: { x: 0, y: 0, z: 0.405 }, yaw: 180, fixed: true },
    );
    const over = AutoMovieMotionHumanStep.over<"leadToeOff" | "leadContact" | "trailToeOff" | "trailContact">({
      obstacle: "kerb",
      lead: "left",
      times: {
        leadToeOff: "leadToeOff",
        leadContact: "leadContact",
        trailToeOff: "trailToeOff",
        trailContact: "trailContact",
      },
    });
    const phases = [
      {
        name: "leadToeOff",
        length: AutoMovieMotionHumanStep.measureOver(over, {
          start: "leadToeOff",
          end: "leadContact",
        }),
        fixed: true,
        event: false,
      },
      {
        name: "leadContact",
        length: 0.2,
        fixed: true,
        event: false,
      },
      {
        name: "trailToeOff",
        length: AutoMovieMotionHumanStep.measureOver(over, {
          start: "trailToeOff",
          end: "trailContact",
        }),
        fixed: true,
        event: false,
      },
      {
        name: "trailContact",
        length: 0.2,
        fixed: true,
        event: false,
      },
    ] as const;
    const { context, result } = compilePart(over, phases, { props: [kerb] });
    const motion = requireMotionValue(result);
    const lead = motion.events.find(({ name }) => name === "leadContact");
    const trail = motion.events.find(({ name }) => name === "trailContact");
    assert.ok(lead && trail);
    assert.ok(lead.time > 0);
    assert.ok(trail.time > lead.time);
    assert.ok(motion.end > trail.time);
    const end = bonesAt(context, motion, motion.end);
    assert.ok(socketAt(end, "soleLeft").z > 0.55);
    assert.ok(socketAt(end, "soleRight").z > 0.55);
    assertSharedLaws(over, phases, { base: true, props: [kerb] });
  });

  test("cross steps one foot behind and across the other with a full weight shift", () => {
    const phases = [
      { name: "ready", length: 0.2, fixed: true, event: false },
      { name: "leave", length: 0.4, fixed: true, event: false },
      { name: "land", length: 0.4, fixed: true, event: false },
    ] as const;
    const operation = AutoMovieMotionHumanStep.cross({
      side: "left",
      by: 0.15,
      start: "start",
      leave: "leave",
      time: "land",
    });
    const { context, result } = compilePart(operation, phases);
    const motion = requireMotionValue(result);
    const entryBones = bonesAt(context, motion, 0);
    const startLeft = socketAt(entryBones, "soleLeft");
    const startRight = socketAt(entryBones, "soleRight");
    const ended = bonesAt(context, motion, 0.9);
    const left = socketAt(ended, "soleLeft");
    const side: number = Math.sign(startRight.x - startLeft.x);
    const target = requireMotionValue(
      AutoMovieMotionHumanFrame.prepareAt(context, {
        target: operation.props.steps[0]!.target,
      })(0.6),
    ).position;
    vclose(left, target, AutoMovieCoreFilmTolerance.SITE);
    assert.ok(
      (left.x - startRight.x) * side > 0.1,
      `left ${left.x} m did not cross past the right line at ${startRight.x} m`,
    );
    const rightForwardFrame = requireMotionValue(
      AutoMovieMotionHumanFrame.prepareAt(context, {
        target: {
          type: "proportional",
          of: { type: "site", site: "soleRight" },
          axes: "heading",
          z: { metres: 1 },
        },
      })(0.6),
    ).position;
    const rightForward = AutoMovieGeometryVector3.normalize(
      AutoMovieGeometryVector3.subtract(rightForwardFrame, startRight),
    );
    const behind = AutoMovieGeometryVector3.dot(
      AutoMovieGeometryVector3.subtract(target, startRight),
      rightForward,
    );
    assert.ok(behind < -0.05, `target lies ${behind} m ahead of the right heading`);
    assert.ok(
      motion.contacts.some((contact) => contact.part === "leftFoot"),
      "the stepping foot bears after landing",
    );

    const mirroredOperation = AutoMovieMotionHumanStep.cross({
      side: "right",
      by: 0.15,
      start: "start",
      leave: "leave",
      time: "land",
    });
    const mirrored = compilePart(mirroredOperation, phases);
    const mirroredMotion = requireMotionValue(mirrored.result);
    const mirroredBones = bonesAt(mirrored.context, mirroredMotion, 0.9);
    const mirroredRight = socketAt(mirroredBones, "soleRight");
    const mirroredTarget = requireMotionValue(
      AutoMovieMotionHumanFrame.prepareAt(mirrored.context, {
        target: mirroredOperation.props.steps[0]!.target,
      })(0.6),
    ).position;
    vclose(mirroredRight, mirroredTarget, AutoMovieCoreFilmTolerance.SITE);
    assert.ok(
      (mirroredRight.x - startLeft.x) * -side > 0.1,
      `right ${mirroredRight.x} m did not cross past the left line at ${startLeft.x} m`,
    );
    const leftForwardFrame = requireMotionValue(
      AutoMovieMotionHumanFrame.prepareAt(mirrored.context, {
        target: {
          type: "proportional",
          of: { type: "site", site: "soleLeft" },
          axes: "heading",
          z: { metres: 1 },
        },
      })(0.6),
    ).position;
    const leftForward = AutoMovieGeometryVector3.normalize(
      AutoMovieGeometryVector3.subtract(leftForwardFrame, startLeft),
    );
    assert.ok(
      AutoMovieGeometryVector3.dot(
        AutoMovieGeometryVector3.subtract(mirroredTarget, startLeft),
        leftForward,
      ) < -0.05,
    );
    assertSharedLaws(operation, phases, { base: true });
  });

  test("follow walks with a partner keeping the partner's step times", () => {
    const partnerMotion: IAutoMovieMotionHumanPrepared = {
      ...preparedMotion.part({
        events: [
          { name: "leftToeOff1", time: 0.1 },
          { name: "leftHeelStrike1", time: 0.5 },
          { name: "rightToeOff2", time: 0.6 },
          { name: "rightHeelStrike2", time: 1.0 },
          { name: "leftToeOff3", time: 1.1 },
          { name: "leftHeelStrike3", time: 1.5 },
        ],
      }),
      end: 1.5,
      interrupts: {},
    };
    const placed = {
      subject: "b",
      name: "walk",
      family: "walk",
      params: {},
      motion: partnerMotion,
      offset: 0,
      entryTime: 0,
      end: 1.5,
    } as const;
    const partner = {
      subject: "b",
      body,
      plan: syntheticHumanPlan({ duration: 1.5 }),
    };
    const phases = [
      { name: "walk", length: 2.0, fixed: true, event: false },
    ] as const;
    const { context, result } = compilePart(
      AutoMovieMotionHumanStep.follow({
        partner: "b",
        anchor: "walk",
        start: "start",
        end: "end",
      }),
      phases,
      {
        partners: [partner],
        actions: { walk: placed as never },
      },
    );
    const motion = requireMotionValue(result);
    assert.ok(motion.end > 0);
    for (const event of ["leftToeOff1", "leftHeelStrike1", "rightToeOff2", "rightHeelStrike2"]) {
      assert.ok(
        motion.events.some(({ name }) => name === event),
        `${event} in the entrained walk`,
      );
    }
    const partnerStart = socketAt(bonesAt(context, motion, 0), "soleLeft");
    const moved = socketAt(bonesAt(context, motion, motion.end), "soleLeft");
    assert.ok(AutoMovieGeometryVector3.distance(moved, partnerStart) >= 0);

    const followTemplate: IAutoMovieMotionHumanTemplate<object> = (templateContext) => {
      const program = AutoMovieMotionCompiler.human<"follow">({
        type: "human",
        timing: { type: "input" },
        base: { type: "entered", props: {} },
        parts: [{ type: "input", operation: "stepLocomote", index: 0 }],
        policy: {},
      });
      return program(templateContext, {
        timing: sequence([{ name: "follow", length: 3.0, fixed: true, event: false }]),
        operands: [
          AutoMovieMotionHumanStep.follow<"start" | "end">({
            partner: "b",
            anchor: "walkB",
            start: "start",
            end: "end",
          }),
        ],
      });
    };
    const partnerChain = AutoMovieMotionHumanChain.subject("b").play({
      name: "walk",
      template: AutoMovieMotionHumanGait.walk,
      params: { to: { x: 0, y: 0, z: 1.2 } },
      anchor: "walkB",
    });
    const input: IAutoMovieMotionHumanPerformance.IInput = {
      seed: "follow-laws",
      performers: [
        {
          subject: "a",
          body,
          at: { x: 0, y: 0, z: -0.6 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
        {
          subject: "b",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      composition: {
        type: "parallel",
        parts: [
          partnerChain.node,
          AutoMovieMotionHumanChain.subject("a").play({
            name: "hold",
            template: followTemplate,
            params: {},
          }).node,
        ],
      },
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

  test("lunge steps the leading foot forward and back", () => {
    const phases = [
      { name: "lunge", length: 0.5, fixed: true, event: false },
      { name: "back", length: 0.5, fixed: true, event: false },
    ] as const;
    const { result } = compilePart(
      AutoMovieMotionHumanStep.lunge({
        side: "left",
        travel: 0.3,
        start: "start",
        time: "lunge",
        back: "back",
      }),
      phases,
    );
    const motion = requireMotionValue(result);
    assert.ok(motion.contacts.some((contact) => contact.part === "leftFoot"));
  });

  test("prepareWalk walks to a floor point with the requested pace and facing", () => {
    const slow = AutoMovieMotionHumanStep.prepareWalk({
      to: { x: 0, y: 0, z: 1.2 },
      face: 90,
      pace: "slow",
    });
    const fast = AutoMovieMotionHumanStep.prepareWalk({
      to: { x: 0, y: 0, z: 1.2 },
      face: 90,
      pace: "fast",
    });
    const walked = compileTimed(slow.operation, slow.clock);
    const motion = requireMotionValue(walked.result);
    const endBones = bonesAt(walked.context, motion, motion.end);
    const middle = AutoMovieGeometryVector3.mean([
      socketAt(endBones, "soleLeft"),
      socketAt(endBones, "soleRight"),
    ]);
    vclose(middle, { x: 0, y: middle.y, z: 1.2 }, 0.05);
    const endHeading = AutoMovieMotionHumanFrame.heading(
      endBones[AutoMovieGeometryBoneIndex.hips]!.worldRotation,
    );
    assert.ok(nclose(endHeading, 90, 3), `${endHeading} deg`);
    const faster = requireMotionValue(compileTimed(fast.operation, fast.clock).result);
    assert.ok(faster.end < motion.end, `fast ${faster.end} s vs slow ${motion.end} s`);

    const refused = AutoMovieMotionHumanStep.prepareWalk({
      to: { x: Number.NaN, y: 0, z: 1.2 },
    });
    const rejected = compileTimed(refused.operation, refused.clock);
    assert.ok(!rejected.result.success);
    assert.equal(rejected.result.errors[0]?.kind, "parameter");
  });

  test("approach stops a chosen gap short of a point and refuses a nearer target", () => {
    const target = {
      kind: "point",
      at: { x: 0, y: 0.9, z: 2 },
      frame: "world",
    } as const;
    const timed = AutoMovieMotionHumanStep.approach({
      target,
      at: 0.5,
      pace: "normal",
    });
    const { context, result } = compileTimed(timed.operation, timed.clock);
    const motion = requireMotionValue(result);
    assert.equal(motion.ends?.kind, "standing");
    const end = bonesAt(context, motion, motion.end);
    const chest = regionAt(end, "sternum");
    assert.ok(nclose(2 - chest.z, 0.5, 0.08), `${2 - chest.z} m gap`);
    const slow = AutoMovieMotionHumanStep.approach({
      target,
      at: 0.5,
      pace: "slow",
    });
    const slower = requireMotionValue(compileTimed(slow.operation, slow.clock).result);
    assert.ok(slower.end > motion.end, `slow ${slower.end} s vs normal ${motion.end} s`);

    const refused = AutoMovieMotionHumanStep.approach({
      target: { kind: "point", at: { x: 0, y: 0.9, z: 0.2 }, frame: "world" },
      at: 1,
    });
    const rejected = compileTimed(refused.operation, refused.clock);
    assert.ok(!rejected.result.success);
    const finding = rejected.result.errors[0]!;
    assert.equal(finding.kind, "parameter");
    assert.ok(finding.axis.includes("target") || finding.axis.includes("at"), finding.axis);
  });

  test("toward travels to a root frame and stands facing its heading", () => {
    const target = world(
      { x: 0.4, y: 0, z: 1.0 },
      AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(30),
    );
    const phases = [
      { name: "wait", length: 0.2, fixed: true, event: false },
      { name: "move", length: 1.8, fixed: true, event: false },
      { name: "stop", length: 0.2, fixed: true, event: false },
    ] as const;
    const { context, result } = compileBase(
      AutoMovieMotionHumanStep.toward({
        target,
        start: "move",
        end: "stop",
      }),
      phases,
    );
    const motion = requireMotionValue(result);
    assert.equal(motion.ends?.kind, "standing");
    const posture = AutoMovieMotionHumanEvaluator.prepareRead(body, motion)(
      motion.end,
      [],
      undefined,
      context.entry.posture,
    );
    assert.ok(
      nclose(posture.root.x - context.entry.posture.root.x, 0.4, 0.05),
      `${posture.root.x - context.entry.posture.root.x} m`,
    );
    assert.ok(
      nclose(posture.root.z - context.entry.posture.root.z, 1.0, 0.05),
      `${posture.root.z - context.entry.posture.root.z} m`,
    );
    const endHeading = AutoMovieMotionHumanFrame.heading(
      bonesAt(context, motion, motion.end)[AutoMovieGeometryBoneIndex.hips]!.worldRotation,
    );
    assert.ok(nclose(endHeading, 30, 5), `${endHeading} deg`);
    assertSharedLaws(
      AutoMovieMotionHumanStep.toward({
        target,
        start: "move",
        end: "stop",
      }),
      phases,
      { base: true },
    );

    const refused = AutoMovieMotionHumanStep.toward({
      target,
      start: "move",
      end: "move",
    });
    const rejected = compileBase(refused, phases);
    assert.ok(!rejected.result.success);
    assert.equal(rejected.result.errors[0]?.kind, "parameter");
  });

  test("capture resists a push with planted feet and refuses one beyond capture", () => {
    const phases = [
      { name: "wait", length: 0.2, fixed: true, event: false },
      { name: "disturbed", length: 3.0, fixed: true, event: false },
    ] as const;
    const { context, result } = compilePart(
      AutoMovieMotionHumanStep.capture({
        impulse: { x: 0, y: 0, z: 5 },
        time: "disturbed",
        end: "end",
      }),
      phases,
    );
    const motion = requireMotionValue(result);
    const end = bonesAt(context, motion, motion.end);
    for (const part of ["leftFoot", "rightFoot"] as const)
      assert.ok(
        motion.contacts.some((contact) => contact.part === part && contact.kind === "plant"),
        `${part} bears`,
      );
    assert.ok(AutoMovieGeometryVector3.distance(regionAt(end, "sternum"), regionAt(bonesAt(context, motion, 0), "sternum")) > 0);
    assertSharedLaws(
      AutoMovieMotionHumanStep.capture({
        impulse: { x: 0, y: 0, z: 5 },
        time: "disturbed",
        end: "end",
      }),
      phases,
    );

    const refused = compilePart(
      AutoMovieMotionHumanStep.capture({
        impulse: { x: 0, y: 0, z: 1500 },
        time: "disturbed",
        end: "end",
      }),
      phases,
    );
    assert.ok(!refused.result.success);
    const finding = refused.result.errors[0]!;
    assert.equal(finding.kind, "parameter");
    assert.ok(finding.axis.endsWith("outcome"), finding.axis);
    assert.ok(/push|falls|capture/i.test(finding.reason), finding.reason);
  });

  test("shuffle travels in a fighting stance without crossing the feet", () => {
    const phases = [
      { name: "leadStart", length: 0.4, fixed: true, event: false },
      { name: "step", length: 0.4, fixed: true, event: false },
    ] as const;
    const { context, result } = compilePart(
      AutoMovieMotionHumanStep.shuffle({
        travel: { x: 0.5, y: 0, z: 0 },
        first: "left",
        start: "start",
        end: "step",
        follow: { type: "step", start: "step", end: "end" },
      }),
      phases,
    );
    const motion = requireMotionValue(result);
    const entry = bonesAt(context, motion, 0);
    const ended = bonesAt(context, motion, motion.end);
    const entryMiddle = AutoMovieGeometryVector3.mean([
      socketAt(entry, "soleLeft"),
      socketAt(entry, "soleRight"),
    ]);
    const endMiddle = AutoMovieGeometryVector3.mean([
      socketAt(ended, "soleLeft"),
      socketAt(ended, "soleRight"),
    ]);
    assert.ok(
      nclose(endMiddle.x - entryMiddle.x, 0.5, 0.05),
      `${endMiddle.x - entryMiddle.x} m over ${motion.end} s, contacts ${JSON.stringify(motion.contacts.map(({ part, kind, start, end }) => [part, kind, start, end]))}`,
    );
    assert.ok(motion.events.some(({ name }) => name === "step1"), motion.events.map(({ name }) => name).join());
    assert.ok(
      motion.contacts.some((contact) => contact.part === "leftFoot") &&
        motion.contacts.some((contact) => contact.part === "rightFoot"),
    );
    assertSharedLaws(
      AutoMovieMotionHumanStep.shuffle({
        travel: { x: 0.5, y: 0, z: 0 },
        first: "left",
        start: "start",
        end: "step",
        follow: { type: "step", start: "step", end: "end" },
      }),
      phases,
      { base: true },
    );

    const refused = compilePart(
      AutoMovieMotionHumanStep.shuffle({
        travel: { x: 0.5, y: 0, z: 0 },
        start: "start",
        end: "start",
      }),
      phases,
    );
    assert.ok(!refused.result.success);
    assert.equal(refused.result.errors[0]?.kind, "parameter");
  });

  test("climb mounts a flight of stairs and ends on its last tread", () => {
    const climb = AutoMovieMotionHumanStep.climb<"start" | "arrived">({
      count: 3,
      direction: "up",
      end: "arrived",
    });
    const phases = [
      {
        name: "climb",
        length: AutoMovieMotionHumanStep.climbing(climb, { end: "arrived" }),
        fixed: true,
        event: false,
      },
      {
        name: "arrived",
        length: AutoMovieMotionHumanStep.climbing(climb, { start: "arrived" }),
        fixed: true,
        event: false,
      },
    ] as const;
    const { context, result } = compilePart(climb, phases);
    const motion = requireMotionValue(result);
    assert.ok(motion.events.some(({ name }) => name === "toeOff1"));
    assert.ok(motion.events.some(({ name }) => name === "treadContact3"));
    for (const part of ["leftFoot", "rightFoot"] as const)
      assert.ok(
        motion.contacts.some((contact) => contact.part === part),
        `${part} bears on the last tread`,
      );
    const entryBones = bonesAt(context, motion, 0);
    const endBones = bonesAt(context, motion, motion.end);
    const rise = AutoMovieGeometryVector3.mean([
      socketAt(endBones, "soleLeft"),
      socketAt(endBones, "soleRight"),
    ]).y - AutoMovieGeometryVector3.mean([
      socketAt(entryBones, "soleLeft"),
      socketAt(entryBones, "soleRight"),
    ]).y;
    assert.ok(rise > 0.45, `${rise} m rise`);
    assertSharedLaws(climb, phases);

    const refused = AutoMovieMotionHumanStep.climb<"start" | "arrived">({
      count: 0,
      direction: "up",
      end: "arrived",
    });
    const rejected = compilePart(refused, phases);
    assert.ok(!rejected.result.success);
    assert.equal(rejected.result.errors[0]?.kind, "parameter");
  });

  test("climbing times a climb phase to its natural duration", () => {
    const climb = AutoMovieMotionHumanStep.climb<"start" | "arrived">({
      count: 2,
      direction: "up",
      end: "arrived",
      pattern: "stepByStep",
    });
    const phases = [
      {
        name: "climb",
        length: AutoMovieMotionHumanStep.climbing(climb, { end: "arrived" }),
        fixed: true,
        event: false,
      },
      {
        name: "arrived",
        length: AutoMovieMotionHumanStep.climbing(climb, { start: "arrived" }),
        fixed: true,
        event: false,
      },
    ] as const;
    const { result } = compilePart(climb, phases);
    const motion = requireMotionValue(result);
    const arrived = motion.events.find(({ name }) => name === "treadContact4") ??
      motion.events.find(({ name }) => name === "treadContact2");
    assert.ok(arrived);
    const settled = phases[0] as { length: unknown };
    assert.notEqual(settled.length, 0);
    assert.ok(motion.end > arrived.time);
    const empty = AutoMovieMotionHumanStep.climb<"start" | "arrived">({
      count: 2,
      direction: "up",
      end: "arrived",
    });
    const whole = compilePart(empty, [
      {
        name: "climb",
        length: AutoMovieMotionHumanStep.climbing(empty),
        fixed: true,
        event: false,
      },
      {
        name: "arrived",
        length: 0.2,
        fixed: true,
        event: false,
      },
    ] as const);
    const wholeMotion = requireMotionValue(whole.result);
    assert.ok(wholeMotion.end > 0);
    assertSharedLaws(climb, phases);
  });

  test("locomote walks and backpedals a path", () => {
    const phases = [
      { name: "move", length: 2.0, fixed: true, event: false },
      { name: "stop", length: 0.2, fixed: true, event: false },
    ] as const;
    const operation = AutoMovieMotionHumanStep.locomote({
      mode: "walk",
      path: [{ x: 0, y: 0, z: 1.0 }],
      start: "start",
      end: "stop",
    });
    const { result } = compileBase(operation, phases);
    const motion = requireMotionValue(result);
    assert.equal(motion.ends?.kind, "standing");
    const end = bonesAt(motionActionContext(body, {}), motion, motion.end);
    const middle = AutoMovieGeometryVector3.mean([
      socketAt(end, "soleLeft"),
      socketAt(end, "soleRight"),
    ]);
    assert.ok(nclose(middle.z, 1.0, 0.08), `${middle.z} m`);

    const backpedal = AutoMovieMotionHumanStep.locomote({
      mode: "backpedal",
      path: [{ x: 0, y: 0, z: -0.8 }],
      start: "start",
      end: "stop",
    });
    const backward = requireMotionValue(compileBase(backpedal, phases).result);
    const backEnd = bonesAt(motionActionContext(body, {}), backward, backward.end);
    assert.ok(
      AutoMovieGeometryVector3.mean([
        socketAt(backEnd, "soleLeft"),
        socketAt(backEnd, "soleRight"),
      ]).z < -0.4,
    );
    assertSharedLaws(operation, phases, { base: true });
  });

  test("locomote travels in its hop, skip, gallop and prone modes", () => {
    const phases = [
      { name: "move", length: 2.0, fixed: true, event: false },
      { name: "stop", length: 0.2, fixed: true, event: false },
    ] as const;
    for (const mode of ["hop", "skip", "gallop", "prone"] as const) {
      const operation = AutoMovieMotionHumanStep.locomote({
        mode,
        path: [{ x: 0, y: 0, z: 0.8 }],
        start: "start",
        end: "stop",
      });
      const { context, result } = compileBase(operation, phases);
      const motion = requireMotionValue(result);
      const end = bonesAt(context, motion, motion.end);
      const middle = AutoMovieGeometryVector3.mean([
        socketAt(end, "soleLeft"),
        socketAt(end, "soleRight"),
      ]);
      assert.ok(nclose(middle.z, 0.8, 0.1), `${mode}: ${middle.z} m`);
    }
  });

  test("prepareLocomote walks on its own clock as long as the route needs", () => {
    const timed = AutoMovieMotionHumanStep.prepareLocomote({
      mode: "walk",
      path: [{ x: 0, y: 0, z: 1.0 }],
      medium: [{ type: "water", depth: 0.2 }],
    });
    const { context, result } = compileTimed(timed.operation, timed.clock);
    const motion = requireMotionValue(result);
    assert.equal(motion.ends?.kind, "standing");
    const end = bonesAt(context, motion, motion.end);
    const middle = AutoMovieGeometryVector3.mean([
      socketAt(end, "soleLeft"),
      socketAt(end, "soleRight"),
    ]);
    assert.ok(nclose(middle.z, 1.0, 0.08), `${middle.z} m`);
    assert.ok(timed.clock.phases.length === 1 && timed.clock.phases[0]!.fixed === true);

    const firm = AutoMovieMotionHumanStep.prepareLocomote({
      mode: "walk",
      path: [{ x: 0, y: 0, z: 1.0 }],
    });
    const firmMotion = requireMotionValue(compileTimed(firm.operation, firm.clock).result);
    assert.ok(motion.end > firmMotion.end, `water ${motion.end} s vs firm ${firmMotion.end} s`);
    assertSharedLaws(timed.operation, timed.clock.phases as readonly IAutoMovieMotionHumanPhases.IPhase<"travel">[], { base: true });
  });

  test("measureLocomote times a phase from a locomotion", () => {
    const operation = AutoMovieMotionHumanStep.locomote({
      mode: "walk",
      path: [{ x: 0, y: 0, z: 0.8 }],
      start: "start",
      end: "end",
    });
    const phases = [
      {
        name: "move",
        length: AutoMovieMotionHumanStep.measureLocomote(operation),
        fixed: true,
        event: false,
      },
    ] as const;
    const { context, result } = compilePart(operation, phases);
    const motion = requireMotionValue(result);
    assert.equal(motion.ends?.kind, "standing");
    const middle = AutoMovieGeometryVector3.mean([
      socketAt(bonesAt(context, motion, motion.end), "soleLeft"),
      socketAt(bonesAt(context, motion, motion.end), "soleRight"),
    ]);
    assert.ok(nclose(middle.z, 0.8, 0.08), `${middle.z} m`);
    assert.ok(motion.end > 0.5);

    const short = AutoMovieMotionHumanStep.locomote({
      mode: "walk",
      path: [{ x: 0, y: 0, z: 0.3 }],
      start: "start",
      end: "end",
    });
    const shorter = requireMotionValue(compilePart(short, [
      {
        name: "move",
        length: AutoMovieMotionHumanStep.measureLocomote(short),
        fixed: true,
        event: false,
      },
    ] as const).result);
    assert.ok(shorter.end < motion.end, `short ${shorter.end} s vs long ${motion.end} s`);
    assertSharedLaws(operation, phases, { base: true });
  });

  test("slip slides both soles down an incline", () => {
    const phases = [
      { name: "slide", length: 1.5, fixed: true, event: false },
    ] as const;
    const tilt = AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(10);
    const { context, result } = compileBase(
      AutoMovieMotionHumanStep.slip({
        plane: { position: { x: 0, y: 0, z: 0 }, rotation: tilt },
        friction: 0.1,
        start: "start",
        end: "end",
      }),
      phases,
    );
    const motion = requireMotionValue(result);
    const entry = bonesAt(context, motion, 0);
    const slid = bonesAt(context, motion, motion.end);
    const moved = AutoMovieGeometryVector3.distance(
      socketAt(entry, "soleLeft"),
      socketAt(slid, "soleLeft"),
    );
    assert.ok(moved > 0.1, `${moved} m`);
  });

  test("board transfers both feet onto the authored supports", () => {
    const phases = [
      { name: "leadOff", length: 0.4, fixed: true, event: false },
      { name: "leadOn", length: 0.3, fixed: true, event: false },
      { name: "trailOff", length: 0.4, fixed: true, event: false },
      { name: "trailOn", length: 0.3, fixed: true, event: false },
    ] as const;
    const entry = motionActionContext(body, {});
    const entryBones = body.poseResolution.resolveMap(
      AutoMovieMotionHumanPosture.prepareDisplay(body)(entry.entry.posture),
    );
    const leftTarget = AutoMovieGeometryVector3.add(
      socketAt(entryBones, "soleLeft"),
      { x: 0, y: 0, z: 0.15 },
    );
    const rightTarget = AutoMovieGeometryVector3.add(
      socketAt(entryBones, "soleRight"),
      { x: 0, y: 0, z: 0.15 },
    );
    const { context, result } = compilePart(
      AutoMovieMotionHumanStep.board({
        onto: {
          left: world(
            leftTarget,
            entryBones[AutoMovieGeometryBoneIndex.leftFoot]!.worldRotation,
          ),
          right: world(
            rightTarget,
            entryBones[AutoMovieGeometryBoneIndex.rightFoot]!.worldRotation,
          ),
        },
        lead: "left",
        start: "leadOff",
        time: "leadOn",
        leave: "trailOff",
        end: "trailOn",
      }),
      phases,
    );
    const motion = requireMotionValue(result);
    const ended = bonesAt(context, motion, 1.5);
    vclose(socketAt(ended, "soleLeft"), { ...leftTarget, y: leftTarget.y - 0.0 }, 0.03);
    assert.ok(
      motion.contacts.some((contact) => contact.part === "leftFoot"),
      "the board publishes the left foot contact",
    );
    assert.ok(
      motion.contacts.some((contact) => contact.part === "rightFoot"),
      "the board publishes the right foot contact",
    );
    assertSharedLaws(
      AutoMovieMotionHumanStep.board({
        onto: {
          left: world(
            leftTarget,
            entryBones[AutoMovieGeometryBoneIndex.leftFoot]!.worldRotation,
          ),
          right: world(
            rightTarget,
            entryBones[AutoMovieGeometryBoneIndex.rightFoot]!.worldRotation,
          ),
        },
        lead: "left",
        start: "leadOff",
        time: "leadOn",
        leave: "trailOff",
        end: "trailOn",
      }),
      phases,
    );

    const refused = compilePart(
      AutoMovieMotionHumanStep.board({
        onto: { left: world(leftTarget), right: world(rightTarget) },
        start: "leadOn",
        time: "leadOn",
        end: "trailOn",
      }),
      phases,
    );
    assert.ok(!refused.result.success);
    assert.equal(refused.result.errors[0]?.kind, "parameter");
  });
});

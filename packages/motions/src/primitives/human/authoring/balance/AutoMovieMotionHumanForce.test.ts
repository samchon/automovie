import { AutoMovieCoreFilmTolerance, AutoMovieCoreKinematics } from "@automovie/core";
import { AutoMovieGeometryBoneIndex, AutoMovieGeometryVector3 } from "@automovie/geometry";
import { vclose } from "@automovie/config";

import type {
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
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
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanForce,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanVerdicts,
} from "../../../../index";
import { humanFixtureBody } from "../../../../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../../../../internal/test/motions/motionActionContext";
import { requireMotionValue } from "../../../../internal/test/motions/requireMotionValue";
import { syntheticHumanPlan } from "../../../../internal/test/motions/synthetic/syntheticHumanPlan";

let body: IAutoMovieMotionHumanBody;

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

function world(position: IAutoMovieVector3): IAutoMovieMotionFrameTargetWorld {
  return {
    type: "world",
    transform: { position, rotation: IDENTITY },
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

function partnerOption(apart: number = 0.5): {
  partners: readonly motionActionContext.IPartner[];
  partnerContext: ReturnType<typeof motionActionContext>;
} {
  const partnerContext = motionActionContext(body, {}, {
    subject: "b",
    at: { x: 0, y: 0, z: apart },
    yaw: 180,
  });
  return {
    partnerContext,
    partners: [
      {
        subject: "b",
        body,
        plan: syntheticHumanPlan({
          duration: 2,
          posture: partnerContext.entry.posture,
        }),
      },
    ],
  };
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

function regionAt(
  bones: IAutoMovieResolvedBones,
  name: keyof IAutoMovieMotionHumanBody["surfaces"]["regions"],
): IAutoMovieVector3 {
  const frame = body.surfaces.regions[name];
  return AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(frame)(
    bones[AutoMovieGeometryBoneIndex[frame.bone]]!,
  );
}

function constantForce(motion: IAutoMovieMotionHumanPrepared): IAutoMovieVector3 {
  let total: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  for (const force of motion.forces) {
    const value = force.force;
    if (typeof value === "function" || !("type" in value) || value.type !== "constant")
      throw new Error("a constant pull reports a constant force");
    total = AutoMovieGeometryVector3.add(total, value.value);
  }
  return total;
}

function assertSharedLaws<Phase extends string>(
  operation: IAutoMovieMotionHumanOperand<Phase | "start" | "end">,
  phases: readonly IAutoMovieMotionHumanPhases.IPhase<Phase>[],
  options: { withPartner?: boolean } = {},
): void {
  const template: IAutoMovieMotionHumanTemplate<object> = (context) => {
    const program = AutoMovieMotionCompiler.human<Phase>({
      type: "human",
      timing: { type: "input" },
      base: { type: "entered", props: {} },
      parts: [{ type: "input", operation: operation.type, index: 0 }],
      policy: {},
    });
    return program(context, {
      timing: sequence(phases),
      operands: [operation],
    });
  };
  const actor = AutoMovieMotionHumanChain.subject("a").play({
    name: "hold",
    template,
    params: {},
  });
  const input: IAutoMovieMotionHumanPerformance.IInput = {
    seed: "shared-laws",
    performers:
      options.withPartner === true
        ? [
            {
              subject: "a",
              body,
              at: { x: 0, y: 0, z: 0 },
              yaw: 0,
              proficiency: { type: "level", level: "trained" },
            },
            {
              subject: "b",
              body,
              at: { x: 0, y: 0, z: 0.6 },
              yaw: 180,
              proficiency: { type: "level", level: "trained" },
            },
          ]
        : [
            {
              subject: "a",
              body,
              at: { x: 0, y: 0, z: 0 },
              yaw: 0,
              proficiency: { type: "level", level: "trained" },
            },
          ],
    composition:
      options.withPartner === true
        ? {
            type: "parallel",
            parts: [
              AutoMovieMotionHumanChain.subject("b").play({
                name: "stand",
                template: AutoMovieMotionHumanEveryday.stand,
                params: { hold: 2 },
              }).node,
              actor.node,
            ],
          }
        : actor.node,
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

describe("AutoMovieMotionHumanForce declarations", () => {
  test("pull exerts the authored force on the partner over its window", () => {
    const { partners } = partnerOption();
    const phases = [{ name: "pull", length: 1, fixed: true, event: false }] as const;
    const direction: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
    const { result } = compilePart(
      AutoMovieMotionHumanForce.pull({
        subject: "b",
        sites: ["palmRight"],
        at: world({ x: 0, y: 1.0, z: 0.25 }),
        direction,
        force: 80,
        start: "start",
        end: "end",
      }),
      phases,
      { partners },
    );
    const motion = requireMotionValue(result);
    assert.ok(motion.forces.length > 0, "the pull produces a sustained force");
    assert.ok(motion.forces.every(({ subject }) => subject === "b"));
    assert.ok(motion.forces.every(({ start, end }) => start === 0 && end === 1));
    vclose(
      constantForce(motion),
      AutoMovieGeometryVector3.scale(direction, 80),
      1e-6,
    );
  });

  test("unbalance exerts the pull that breaks the partner's base at the window end", () => {
    const { partners } = partnerOption();
    const phases = [{ name: "pull", length: 1, fixed: true, event: false }] as const;
    const { result } = compilePart(
      AutoMovieMotionHumanForce.unbalance({
        subject: "b",
        sites: ["palmRight"],
        at: world({ x: 0, y: 1.0, z: 0.25 }),
        direction: { x: 0, y: 0, z: 1 },
        start: "start",
        end: "end",
      }),
      phases,
      { partners },
    );
    const motion = requireMotionValue(result);
    assert.ok(motion.forces.length > 0);
    assert.ok(motion.forces.every(({ subject, start, end }) =>
      subject === "b" && start === 0 && end === 1));
    const total = constantForce(motion);
    assert.ok(AutoMovieGeometryVector3.length(total) > 0, "a force is chosen for the partner");
  });

  test("enter brings the thrower's fulcrum under the partner's region", () => {
    const { partners, partnerContext } = partnerOption(0.6);
    const phases = [{ name: "enter", length: 1, fixed: true, event: false }] as const;
    const { context, result } = compilePart(
      AutoMovieMotionHumanForce.enter({
        partner: "b",
        fulcrum: "hipRight",
        on: "abdomen",
        start: "start",
        end: "end",
      }),
      phases,
      { partners },
    );
    const motion = requireMotionValue(result);
    const end = bonesAt(context, motion, motion.end);
    const partnerBones = body.poseResolution.resolveMap(
      AutoMovieMotionHumanPosture.prepareDisplay(body)(partnerContext.entry.posture),
    );
    const target = regionAt(partnerBones, "abdomen");
    vclose(regionAt(end, "hipRight"), target, AutoMovieCoreFilmTolerance.SITE);
    assertSharedLaws(
      AutoMovieMotionHumanForce.enter({
        partner: "b",
        fulcrum: "hipRight",
        on: "abdomen",
        start: "start",
        end: "end",
      }),
      phases,
      { withPartner: true },
    );

    const refused = compilePart(
      AutoMovieMotionHumanForce.enter({
        partner: "missing",
        fulcrum: "hipRight",
        on: "abdomen",
        start: "start",
        end: "end",
      }),
      phases,
      { partners },
    );
    assert.ok(!refused.result.success);
    assert.equal(refused.result.errors[0]?.kind, "affordance");
  });

  test("respond absorbs a push over planted feet and steps for a push past them", () => {
    const phases = [{ name: "answer", length: 3, fixed: true, event: false }] as const;
    const absorbOperation = AutoMovieMotionHumanForce.respond({
      start: "start",
      end: "end",
      outcome: "absorb",
      impulse: { x: 0, y: 0, z: 5 },
    });
    const absorbed = compilePart(absorbOperation, phases);
    const absorbedMotion = requireMotionValue(absorbed.result);
    for (const part of ["leftFoot", "rightFoot"] as const)
      assert.ok(
        absorbedMotion.contacts.some((contact) => contact.part === part && contact.kind === "plant"),
        `${part} stays planted`,
      );
    assert.ok(
      !absorbedMotion.events.some(({ name }) => name === "caught"),
      "absorbing emits no recovery landing",
    );
    assertSharedLaws(absorbOperation, phases);

    const stepOperation = AutoMovieMotionHumanForce.respond({
      start: "start",
      end: "end",
      outcome: "step",
      push: {
        speed: 0.8,
        from: world({ x: 0, y: 1.0, z: 1.0 }),
      },
    });
    const stepped = compilePart(stepOperation, phases);
    const steppedMotion = requireMotionValue(stepped.result);
    const tipped = steppedMotion.events.find(({ name }) => name === "tipped");
    const caught = steppedMotion.events.find(({ name }) => name === "caught");
    assert.ok(tipped && caught);
    assert.ok(tipped.time > 0 && tipped.time < caught.time && caught.time < steppedMotion.end);
    assertSharedLaws(stepOperation, phases);

    const mismatch = compilePart(
      AutoMovieMotionHumanForce.respond({
        start: "start",
        end: "end",
        outcome: "step",
        impulse: { x: 0, y: 0, z: 5 },
      }),
      phases,
    );
    assert.ok(!mismatch.result.success);
    assert.equal(mismatch.result.errors[0]?.kind, "parameter");
    assert.ok(mismatch.result.errors[0]?.axis.endsWith("outcome"));

    const both = compilePart(
      AutoMovieMotionHumanForce.respond({
        start: "start",
        end: "end",
        outcome: "absorb",
        impulse: { x: 0, y: 0, z: 5 },
        push: { speed: 0.8, from: world({ x: 0, y: 1.0, z: 1.0 }) },
      }),
      phases,
    );
    assert.ok(!both.result.success);
    assert.equal(both.result.errors[0]?.kind, "parameter");
    assert.ok(both.result.errors[0]?.axis.endsWith("push"));
  });

  test("respond draws a body along the pull until its base breaks", () => {
    const phases = [{ name: "answer", length: 3, fixed: true, event: false }] as const;
    const { result } = compilePart(
      AutoMovieMotionHumanForce.respond({
        start: "start",
        end: "end",
        outcome: "drawn",
        impulse: { x: 0, y: 0, z: 5 },
      }),
      phases,
    );
    const motion = requireMotionValue(result);
    assert.ok(motion.events.some(({ name }) => name === "kuzushi"));
  });

  test("pivot turns the drawn body over the thrower's fulcrum", () => {
    const { partners } = partnerOption(0.6);
    const phases = [{ name: "turn", length: 2, fixed: true, event: false }] as const;
    const { result } = compilePart(
      AutoMovieMotionHumanForce.pivot({
        by: "b",
        fulcrum: "hipRight",
        on: "abdomen",
        start: "start",
        end: "end",
      }),
      phases,
      { partners },
    );
    const motion = requireMotionValue(result);
    const names = motion.events.map(({ name }) => name);
    assert.ok(names.includes("kuzushi"), names.join());
    assert.ok(names.includes("release"), names.join());
  });
});

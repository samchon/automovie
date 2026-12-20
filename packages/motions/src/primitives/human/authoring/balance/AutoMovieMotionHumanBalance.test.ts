import { AutoMovieCoreFilmTolerance, AutoMovieCoreKinematics } from "@automovie/core";
import { AutoMovieGeometryBoneIndex, AutoMovieGeometryVector3 } from "@automovie/geometry";
import { nclose, vclose } from "@automovie/config";

import type {
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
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
  AutoMovieMotionHumanBalance,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEvaluator,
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

function compileParts<Phase extends string>(
  operations: readonly IAutoMovieMotionHumanOperand<Phase | "start" | "end">[],
  phases: readonly IAutoMovieMotionHumanPhases.IPhase<Phase>[],
  options: motionActionContext.IOptions = {},
): { context: IAutoMovieMotionHumanActionContext; result: PartResult } {
  const context = motionActionContext(body, {}, options);
  const program = AutoMovieMotionCompiler.human<Phase>({
    type: "human",
    timing: { type: "input" },
    base: { type: "entered", props: {} },
    parts: operations.map((operation, index) => ({
      type: "input" as const,
      operation: operation.type,
      index,
    })),
    policy: {},
  });
  const result = program(context, {
    timing: sequence(phases),
    operands: operations,
  });
  return { context, result };
}

function compilePart<Phase extends string>(
  operation: IAutoMovieMotionHumanOperand<Phase | "start" | "end">,
  phases: readonly IAutoMovieMotionHumanPhases.IPhase<Phase>[],
  options: motionActionContext.IOptions = {},
): { context: IAutoMovieMotionHumanActionContext; result: PartResult } {
  return compileParts([operation], phases, options);
}

function postureAt(
  context: IAutoMovieMotionHumanActionContext,
  motion: IAutoMovieMotionHumanPrepared,
  time: number,
): IAutoMovieMotionHumanPosture {
  const inputs = motion.inputs.map(({ target }) =>
    AutoMovieMotionHumanFrame.prepareSample(context, { target }),
  );
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  return read(
    time,
    inputs.map((input) => requireMotionValue(input(time))),
    undefined,
    context.entry.posture,
  );
}

function bonesAt(
  context: IAutoMovieMotionHumanActionContext,
  motion: IAutoMovieMotionHumanPrepared,
  time: number,
): IAutoMovieResolvedBones {
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  return body.poseResolution.resolveMap(
    display(postureAt(context, motion, time)),
  );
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

function centreOfMass(bones: IAutoMovieResolvedBones): IAutoMovieVector3 {
  return AutoMovieCoreKinematics.prepareResolveAutoMovieCenterOfMassPlace(
    body.massModel,
  )(bones);
}

function supportBounds(bones: IAutoMovieResolvedBones): {
  minimum: IAutoMovieVector3;
  maximum: IAutoMovieVector3;
} {
  const points = [
    socketAt(bones, "heelLeft"),
    socketAt(bones, "ballLeft"),
    socketAt(bones, "toeLeft"),
    socketAt(bones, "heelRight"),
    socketAt(bones, "ballRight"),
    socketAt(bones, "toeRight"),
  ];
  return {
    minimum: {
      x: Math.min(...points.map(({ x }) => x)),
      y: Math.min(...points.map(({ y }) => y)),
      z: Math.min(...points.map(({ z }) => z)),
    },
    maximum: {
      x: Math.max(...points.map(({ x }) => x)),
      y: Math.max(...points.map(({ y }) => y)),
      z: Math.max(...points.map(({ z }) => z)),
    },
  };
}

function assertSharedLaws<Phase extends string>(
  operation: IAutoMovieMotionHumanOperand<Phase | "start" | "end">,
  phases: readonly IAutoMovieMotionHumanPhases.IPhase<Phase>[],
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

describe("AutoMovieMotionHumanBalance declarations", () => {
  test("lateralShift moves the hips by its signed distance over planted feet and returns", () => {
    const phases = [
      { name: "move", length: 0.8, fixed: true, event: false },
      { name: "shifted", length: 0.5, fixed: true, event: false },
      { name: "return", length: 0.8, fixed: true, event: false },
    ] as const;
    const shift = (by: number) =>
      compilePart(
        AutoMovieMotionHumanBalance.lateralShift({
          by,
          start: "start",
          end: "end",
          rise: { start: "start", end: "shifted" },
          fall: { start: "return", end: "end" },
        }),
        phases,
      );
    const left = shift(0.1);
    const motion = requireMotionValue(left.result);
    const entry = bonesAt(left.context, motion, 0);
    const held = bonesAt(left.context, motion, 1.0);
    const back = bonesAt(left.context, motion, 2.1);
    const hipsMove: number =
      held[AutoMovieGeometryBoneIndex.hips]!.worldPosition.x -
      entry[AutoMovieGeometryBoneIndex.hips]!.worldPosition.x;
    assert.ok(nclose(hipsMove, 0.1, 0.03), `${hipsMove} m`);
    for (const socket of ["soleLeft", "soleRight"] as const)
      vclose(socketAt(held, socket), socketAt(entry, socket), AutoMovieCoreFilmTolerance.SITE);
    const returned: number =
      back[AutoMovieGeometryBoneIndex.hips]!.worldPosition.x -
      entry[AutoMovieGeometryBoneIndex.hips]!.worldPosition.x;
    assert.ok(Math.abs(returned) < 0.02, `${returned} m`);

    const right = shift(-0.1);
    const rightMotion = requireMotionValue(right.result);
    const rightEntry = bonesAt(right.context, rightMotion, 0);
    const rightHeld = bonesAt(right.context, rightMotion, 1.0);
    assert.ok(
      rightHeld[AutoMovieGeometryBoneIndex.hips]!.worldPosition.x -
        rightEntry[AutoMovieGeometryBoneIndex.hips]!.worldPosition.x <
        -0.07,
    );
    assertSharedLaws(
      AutoMovieMotionHumanBalance.lateralShift({
        by: 0.1,
        start: "start",
        end: "end",
        rise: { start: "start", end: "shifted" },
        fall: { start: "return", end: "end" },
      }),
      phases,
    );

    const refused = compilePart(
      AutoMovieMotionHumanBalance.lateralShift({
        by: Number.NaN,
        start: "start",
        end: "end",
      }),
      phases,
    );
    assert.ok(!refused.result.success);
    assert.equal(refused.result.errors[0]?.kind, "parameter");
  });

  test("keep brings the centre of mass over the bearing soles under a lean", () => {
    const phases = [{ name: "hold", length: 1, fixed: true, event: false }] as const;
    const standing = motionActionContext(body, {});
    const offset = { ...standing.entry.posture.root, z: standing.entry.posture.root.z + 0.25 };
    const options: motionActionContext.IOptions = {
      posture: { ...standing.entry.posture, root: offset },
    };
    const unkept = compileParts([], phases, options);
    const unkeptMotion = requireMotionValue(unkept.result);
    const unkeptBones = bonesAt(unkept.context, unkeptMotion, 0.7);
    const unkeptCom = centreOfMass(unkeptBones);
    const unkeptBounds = supportBounds(unkeptBones);
    assert.ok(
      unkeptCom.z > unkeptBounds.maximum.z + 0.01,
      `the offset leaves the centre at ${JSON.stringify(unkeptCom)} over ${JSON.stringify(unkeptBounds)}`,
    );

    const keep = AutoMovieMotionHumanBalance.keep({
      by: "hips",
      weight: 1,
      ramp: { in: 0.1, out: 0.1 },
      start: "start",
      end: "end",
    });
    const balanced = compileParts([keep], phases, options);
    const motion = requireMotionValue(balanced.result);
    const bones = bonesAt(balanced.context, motion, 0.7);
    const com = centreOfMass(bones);
    const bounds = supportBounds(bones);
    assert.ok(
      com.x >= bounds.minimum.x - 0.01 &&
        com.x <= bounds.maximum.x + 0.01 &&
        com.z >= bounds.minimum.z - 0.01 &&
        com.z <= bounds.maximum.z + 0.01,
      `centre ${JSON.stringify(com)} over ${JSON.stringify(bounds)}`,
    );

    const trunkKeep = compileParts(
      [
        AutoMovieMotionHumanBalance.keep({
          by: "trunk",
          weight: 1,
          ramp: { in: 0.1, out: 0.1 },
          start: "start",
          end: "end",
        }),
      ],
      phases,
      options,
    );
    const trunkMotion = requireMotionValue(trunkKeep.result);
    const trunkBones = bonesAt(trunkKeep.context, trunkMotion, 0.7);
    const trunkCom = centreOfMass(trunkBones);
    const trunkBounds = supportBounds(trunkBones);
    assert.ok(
      trunkCom.z <= trunkBounds.maximum.z + 0.01,
      `trunk centre ${JSON.stringify(trunkCom)} over ${JSON.stringify(trunkBounds)}`,
    );

    const zero = compileParts(
      [
        AutoMovieMotionHumanBalance.keep({
          weight: 0,
          start: "start",
          end: "end",
        }),
      ],
      phases,
      options,
    );
    const zeroMotion = requireMotionValue(zero.result);
    const zeroCom = centreOfMass(bonesAt(zero.context, zeroMotion, 0.7));
    assert.ok(
      Math.abs(zeroCom.z - unkeptCom.z) < 1e-6,
      `weight 0 leaves the centre at z=${zeroCom.z}`,
    );
    assertSharedLaws(
      AutoMovieMotionHumanBalance.keep({
        by: "hips",
        weight: 1,
        ramp: { in: 0.1, out: 0.1 },
        start: "start",
        end: "end",
      }),
      phases,
    );

    for (const bad of [
      AutoMovieMotionHumanBalance.keep({ weight: 1.5, start: "start", end: "end" }),
      AutoMovieMotionHumanBalance.keep({
        ramp: { in: -0.1, out: 0 },
        start: "start",
        end: "end",
      }),
    ]) {
      const refused = compilePart(bad, phases);
      assert.ok(!refused.result.success);
      assert.equal(refused.result.errors[0]?.kind, "parameter");
    }
  });

  test("leanInto balances a sustained force by root or trunk and refuses too large a force", () => {
    const phases = [{ name: "hold", length: 1.2, fixed: true, event: false }] as const;
    const force = {
      type: "force" as const,
      newtons: { x: 0, y: 0, z: -40 },
      at: world({ x: 0, y: 1.2, z: 0.3 }),
    };
    const rootLean = compilePart(
      AutoMovieMotionHumanBalance.leanInto({
        force,
        start: "start",
        end: "end",
        by: "root",
      }),
      phases,
    );
    const rootMotion = requireMotionValue(rootLean.result);
    const rootEntry = postureAt(rootLean.context, rootMotion, 0);
    const rootHeld = postureAt(rootLean.context, rootMotion, 0.6);
    const rootShift = AutoMovieGeometryVector3.distance(
      { ...rootEntry.root, y: 0 },
      { ...rootHeld.root, y: 0 },
    );
    assert.ok(rootShift > 0.005, `${rootShift} m`);
    assertSharedLaws(
      AutoMovieMotionHumanBalance.leanInto({
        force,
        start: "start",
        end: "end",
        by: "root",
      }),
      phases,
    );

    const trunkLean = compilePart(
      AutoMovieMotionHumanBalance.leanInto({
        force,
        start: "start",
        end: "end",
        by: "trunk",
      }),
      phases,
    );
    const trunkMotion = requireMotionValue(trunkLean.result);
    const trunkEntry = postureAt(trunkLean.context, trunkMotion, 0);
    const trunkHeld = postureAt(trunkLean.context, trunkMotion, 0.6);
    assert.ok(
      AutoMovieGeometryVector3.distance(
        { ...trunkEntry.root, y: 0 },
        { ...trunkHeld.root, y: 0 },
      ) < 0.005,
    );
    const headMove = AutoMovieGeometryVector3.distance(
      bonesAt(trunkLean.context, trunkMotion, 0)[AutoMovieGeometryBoneIndex.head]!.worldPosition,
      bonesAt(trunkLean.context, trunkMotion, 0.6)[AutoMovieGeometryBoneIndex.head]!.worldPosition,
    );
    assert.ok(headMove > 0.01, `${headMove} m head travel`);

    const weightLean = compilePart(
      AutoMovieMotionHumanBalance.leanInto({
        force: {
          type: "weight",
          share: 0.1,
          at: [world({ x: 0.25, y: 1.0, z: 0 })],
        },
        start: "start",
        end: "end",
        by: "root",
      }),
      phases,
    );
    const weightMotion = requireMotionValue(weightLean.result);
    assert.ok(
      AutoMovieGeometryVector3.distance(
        { ...postureAt(weightLean.context, weightMotion, 0).root, y: 0 },
        { ...postureAt(weightLean.context, weightMotion, 0.6).root, y: 0 },
      ) > 0.005,
    );

    const partner = motionActionContext(body, {}, {
      subject: "b",
      at: { x: 0, y: 0, z: 0.2 },
      yaw: 180,
    });
    const loaded = compilePart(
      AutoMovieMotionHumanBalance.leanInto({
        force: {
          type: "load",
          subject: "b",
          through: world({ x: 0, y: 1.0, z: 0.2 }),
        },
        start: "start",
        end: "end",
        by: "root",
      }),
      phases,
      {
        partners: [
          {
            subject: "b",
            body,
            plan: syntheticHumanPlan({ duration: 1.2, posture: partner.entry.posture }),
          },
        ],
      },
    );
    requireMotionValue(loaded.result);

    const refused = compilePart(
      AutoMovieMotionHumanBalance.leanInto({
        force: {
          type: "force",
          newtons: { x: 4000, y: 0, z: 0 },
          at: world({ x: 0, y: 1.2, z: 0.3 }),
        },
        start: "start",
        end: "end",
      }),
      phases,
    );
    assert.ok(!refused.result.success);
    const finding = refused.result.errors[0]!;
    assert.equal(finding.kind, "base");
    assert.ok(finding.axis.endsWith("force"), finding.axis);
    assert.equal(finding.feasible?.kind, "range");
  });
});

import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import assert from "node:assert/strict";

import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import { test } from "vitest";

import { humanFixtureBody } from "../../../../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../../../../internal/test/motions/motionActionContext";
import { requireMotionValue } from "../../../../internal/test/motions/requireMotionValue";
import {
  AutoMovieMotionCompiler,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPose,
} from "../../../../index";

const identity = { x: 0, y: 0, z: 0, w: 1 } as const;

/** The average man standing, the context every prepared reader is bound to. */
async function standing(): Promise<{ body: IAutoMovieMotionHumanBody; context: IAutoMovieMotionHumanActionContext }> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  return { body, context: motionActionContext(body, {}) };
}

type Result = IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null>;

/** Compile one declared operation as the base of an action on fixed phases. */
function compileBase<Phase extends string>(
  context: IAutoMovieMotionHumanActionContext,
  phases: readonly IAutoMovieMotionHumanPhases.IPhase<Phase>[],
  operation: "poseKeys" | "support",
  operand: IAutoMovieMotionHumanOperand<Phase | "start" | "end">,
): Result {
  return AutoMovieMotionCompiler.human<Phase>({
    type: "human",
    timing: AutoMovieMotionHumanPhases.sequenceResult<Phase>({ phases }),
    base: { type: "input", operation, index: 0 },
    parts: [],
    policy: {},
  })(context, { operands: [operand] });
}

/** Compile one declared part over the entered body. */
function compilePart<Phase extends string>(
  context: IAutoMovieMotionHumanActionContext,
  phases: readonly IAutoMovieMotionHumanPhases.IPhase<Phase>[],
  operation: "add",
  operand: IAutoMovieMotionHumanOperand<Phase | "start" | "end">,
): Result {
  return AutoMovieMotionCompiler.human<Phase>({
    type: "human",
    timing: AutoMovieMotionHumanPhases.sequenceResult<Phase>({ phases }),
    base: { type: "entered", props: {} },
    parts: [{ type: "input", operation, index: 0 }],
    policy: {},
  })(context, { operands: [operand] });
}

function refusal(result: IAutoMovieResult<unknown, IAutoMovieMotionError, unknown>): IAutoMovieMotionError {
  assert.ok(!result.success);
  const finding: IAutoMovieMotionError | undefined = result.errors[0];
  assert.ok(finding !== undefined);
  return finding;
}

function reader(body: IAutoMovieMotionHumanBody, context: IAutoMovieMotionHumanActionContext, motion: IAutoMovieMotionHumanPrepared) {
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  return (t: number): IAutoMovieMotionHumanPosture => read(t, [], undefined, context.entry.posture);
}

const ONE_SECOND = [{ name: "move", length: 1, fixed: true, event: false }] as const;

test("prepareLower lowers the root until both planted feet reach their goals", async () => {
  const { body, context } = await standing();
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const raised: IAutoMovieMotionHumanPosture = {
    ...entry,
    root: { ...entry.root, y: entry.root.y + 0.1 },
  };
  const lowered: IAutoMovieMotionHumanPosture = AutoMovieMotionHumanPose.prepareLower(context)(raised);
  assert.ok(lowered.root.y < raised.root.y);
  const bones = body.poseResolution.resolveMap(AutoMovieMotionHumanPose.prepareResolve(context)(lowered));
  for (const side of ["left", "right"] as const) {
    const goal = entry.limbs[`${side}Leg`]!.point as IAutoMovieVector3;
    const shown = bones[AutoMovieGeometryBoneIndex[`${side}Foot`]]!.worldPosition;
    assert.ok(AutoMovieGeometryVector3.distance(shown, goal) < AutoMovieCoreFilmTolerance.SITE, `${side}`);
  }
});

test("prepareResolve clamps a joint past its range and prepareHips puts both hip joints where the resolved posture shows them", async () => {
  const { body, context } = await standing();
  const posture: IAutoMovieMotionHumanPosture = { ...context.entry.posture, yaw: 40 };
  const hips = AutoMovieMotionHumanPose.prepareHips(context)(posture);
  const bones = body.poseResolution.resolveMap(AutoMovieMotionHumanPose.prepareResolve(context)(posture));
  for (const side of ["left", "right"] as const)
    assert.ok(
      AutoMovieGeometryVector3.distance(hips[side], bones[AutoMovieGeometryBoneIndex[`${side}UpperLeg`]]!.worldPosition) <
        AutoMovieCoreFilmTolerance.SITE,
      side,
    );
  // A neck flexed past any range resolves to the same pose as one flexed further still.
  const far = (flexion: number): IAutoMovieMotionHumanPosture => ({
    ...context.entry.posture,
    joints: { ...context.entry.posture.joints, head: [flexion, 0, 0] },
  });
  const resolve = AutoMovieMotionHumanPose.prepareResolve(context);
  assert.deepEqual(resolve(far(400)), resolve(far(500)));
});

test("prepareCarry turns and moves a posture with its frame, its heading included", async () => {
  const { context } = await standing();
  const turn = AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  const posture: IAutoMovieMotionHumanPosture = {
    ...context.entry.posture,
    root: { x: 1, y: context.entry.posture.root.y, z: 0 },
    yaw: 10,
  };
  const carry = AutoMovieMotionHumanPose.prepareCarry(posture, { position: { x: 0, y: 0, z: 0 }, rotation: turn(0) });
  const moved = carry({ position: { x: 0, y: 2, z: 0 }, rotation: turn(90) });
  // A quarter turn about +Y takes +X to -Z.
  assert.ok(AutoMovieGeometryVector3.distance(moved.root, { x: 0, y: posture.root.y + 2, z: -1 }) < 1e-9);
  assert.ok(Math.abs(moved.yaw - 100) < 1e-9);
  const still = carry({ position: { x: 0, y: 0, z: 0 }, rotation: turn(0) });
  assert.ok(AutoMovieGeometryVector3.distance(still.root, posture.root) < 1e-12);
});

test("trajectory follows its sampled value within tolerance and holds its ends", (): void => {
  const sample = (t: number): number[] => [Math.sin(3 * t), t * t];
  const read = AutoMovieMotionHumanPose.trajectory({ start: 0, end: 2, sample });
  for (let t: number = 0; t <= 2; t += 1 / 500)
    sample(t).forEach((value: number, i: number): void =>
      assert.ok(Math.abs(read(t)[i]! - value) <= AutoMovieCoreFilmTolerance.REFINEMENT, `${t} s`),
    );
  assert.deepEqual(read(-1), read(0));
  assert.deepEqual(read(3), read(2));
});

test("exercise declares shapes stated by joints and lift as keys over the entry root, raised by the lift", async () => {
  const { body, context } = await standing();
  const phases = [{ name: "up", length: 0.5, fixed: true, event: false }, { name: "top", length: 0.5, fixed: true }] as const;
  const declared = (lift: number) => {
    const posture = { pitch: 0, roll: 0, yaw: 0, joints: {} };
    return AutoMovieMotionHumanPose.exercise<"up" | "top" | "end">({
      keys: [
        { time: "up", posture: { ...posture, lift: 0 } },
        { time: "top", posture: { ...posture, lift } },
        { time: "end", posture: { ...posture, lift } },
      ],
    });
  };
  assert.equal(declared(0.1).type, "poseKeys");
  const root = (lift: number): number => {
    const motion = requireMotionValue(compileBase(context, phases, "poseKeys", declared(lift)));
    // The second shape is reached at its instant, the start of its phase.
    return reader(body, context, motion)(0.5).root.y;
  };
  const still: number = root(0);
  assert.ok(Math.abs(still - context.entry.posture.root.y) < AutoMovieCoreFilmTolerance.SITE);
  // The lift is a fraction of stature.
  const stature: number = body.measure.stature;
  assert.ok(Math.abs(root(0.1) - still - 0.1 * stature) < AutoMovieCoreFilmTolerance.SITE);
  assert.ok(Math.abs(root(0.2) - still - 0.2 * stature) < AutoMovieCoreFilmTolerance.SITE);
  // With bearing contacts the same shapes declare a supported body for the support fit.
  const posture = { pitch: 0, roll: 0, yaw: 0, joints: {}, lift: 0 };
  const borne = AutoMovieMotionHumanPose.exercise<"up" | "end">({
    keys: [{ time: "up", posture }, { time: "end", posture }],
    support: { contacts: [] },
  });
  assert.equal(borne.type, "support");
});

test("add raises the wrist by the requested clinical flexion and abduction over the window while the body holds", async () => {
  const { body, context } = await standing();
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const declared = AutoMovieMotionHumanPose.add<"raise" | "hold" | "start" | "end">({
    start: "start",
    end: "end",
    angles: { leftHand: [25, -10, 0] },
  });
  assert.equal(declared.type, "add");
  const motion = requireMotionValue(compilePart(context, [
    { name: "raise", length: 0.5, fixed: true, event: false },
    { name: "hold", length: 0.5, fixed: true },
  ], "add", declared));
  const read = reader(body, context, motion);
  const shown = read(0.75);
  const hold = entry.joints.leftHand ?? [0, 0, 0];
  assert.ok(Math.abs((shown.joints.leftHand?.[0] ?? 0) - (hold[0]! + 25)) < 1e-6, "wrist flexion");
  assert.ok(Math.abs((shown.joints.leftHand?.[1] ?? 0) - (hold[1]! - 10)) < 1e-6, "wrist abduction");
  // The other wrist and the root are untouched.
  assert.deepEqual(shown.joints.rightHand, entry.joints.rightHand);
  assert.ok(AutoMovieGeometryVector3.distance(shown.root, entry.root) < 1e-9);
});

test("add flexes the ankle by the requested clinical angle while the body holds", async () => {
  const { body, context } = await standing();
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const motion = requireMotionValue(compilePart(context, [
    { name: "lower", length: 0.5, fixed: true, event: false },
    { name: "hold", length: 0.5, fixed: true },
  ], "add", AutoMovieMotionHumanPose.add<"lower" | "hold" | "start" | "end">({
    start: "start",
    end: "end",
    angles: { leftFoot: [8, 0, 0] },
  })));
  const shown = reader(body, context, motion)(0.75);
  const hold = entry.joints.leftFoot ?? [0, 0, 0];
  assert.ok(Math.abs((shown.joints.leftFoot?.[0] ?? 0) - (hold[0]! + 8)) < 1e-6, "ankle flexion");
});

test("heading, angles, risingAngles, lyingAngles and lying read root attitudes and fresh key angles", (): void => {
  const turned = AutoMovieMotionHumanPose.heading({ yaw: 90, pitch: 0, roll: 0 });
  const ahead = AutoMovieGeometryQuaternion.rotateVector(turned, { x: 0, y: 0, z: 1 });
  // A quarter heading turns forward into the horizontal side, keeping it level.
  assert.ok(Math.abs(Math.abs(ahead.x) - 1) < 1e-12 && Math.abs(ahead.y) < 1e-12 && Math.abs(ahead.z) < 1e-12);
  const back = AutoMovieMotionHumanPose.angles(
    AutoMovieMotionHumanPose.heading({ yaw: 30, pitch: 20, roll: -10 }),
  );
  assert.ok(Math.abs(back.yaw - 30) < 1e-9 && Math.abs(back.pitch - 20) < 1e-9 && Math.abs(back.roll + 10) < 1e-9);
  const rising = AutoMovieMotionHumanPose.risingAngles();
  assert.deepEqual(Object.keys(rising).sort(), ["halfKneel", "prone", "quadruped", "sit", "squat", "stood"]);
  rising.sit.leftUpperLeg = [0, 0, 0];
  assert.notDeepEqual(AutoMovieMotionHumanPose.risingAngles().sit.leftUpperLeg, [0, 0, 0]);
  const lying = AutoMovieMotionHumanPose.lyingAngles();
  assert.deepEqual(Object.keys(lying).sort(), ["lateralLeft", "lateralRight", "prone", "supine"]);
  // On the back, the body's long axis (+Y) lies level and the chest (+Z) faces up.
  const supine = AutoMovieMotionHumanPose.heading(AutoMovieMotionHumanPose.lying({ yaw: 0, turn: 0 }));
  assert.ok(Math.abs(AutoMovieGeometryQuaternion.rotateVector(supine, { x: 0, y: 1, z: 0 }).y) < 1e-9);
  assert.ok(AutoMovieGeometryQuaternion.rotateVector(supine, { x: 0, y: 0, z: 1 }).y > 0.999);
  // Turned half about its long axis it lies on its front.
  const prone = AutoMovieMotionHumanPose.heading(AutoMovieMotionHumanPose.lying({ yaw: 0, turn: 180 }));
  assert.ok(AutoMovieGeometryQuaternion.rotateVector(prone, { x: 0, y: 0, z: 1 }).y < -0.999);
});

test("keys declares postures the compiled body passes through at their instants, the same on every compile and continuous between", async (): Promise<void> => {
  const { body, context } = await standing();
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const first: IAutoMovieMotionHumanPosture = {
    ...entry,
    root: { ...entry.root, x: 0, y: entry.root.y, z: 0 },
    yaw: 0,
    joints: { ...entry.joints, head: [0, 0, 0] },
  };
  const second: IAutoMovieMotionHumanPosture = {
    ...entry,
    root: { ...entry.root, x: 0.4, y: entry.root.y + 0.1, z: 0 },
    yaw: 30,
    joints: { ...entry.joints, head: [20, 0, 0] },
  };
  const declared = AutoMovieMotionHumanPose.keys<"move" | "start" | "end">({
    keys: [
      { time: "start", posture: first },
      { time: "end", posture: second },
    ],
  });
  assert.equal(declared.type, "poseKeys");
  const read = reader(body, context, requireMotionValue(compileBase(context, ONE_SECOND, "poseKeys", declared)));
  const start = read(0);
  const end = read(1);
  assert.ok(Math.abs(start.root.x) < 1e-9 && Math.abs(end.root.x - 0.4) < 1e-9);
  assert.ok(Math.abs(end.root.y - (entry.root.y + 0.1)) < 1e-9);
  assert.ok(Math.abs(end.yaw - 30) < 1e-9);
  assert.ok(Math.abs(start.joints.head?.[0] ?? 0) < 1e-9 && Math.abs((end.joints.head?.[0] ?? 0) - 20) < 1e-9);
  const again = reader(body, context, requireMotionValue(compileBase(context, ONE_SECOND, "poseKeys", declared)));
  for (const time of [0, 0.25, 0.5, 0.75, 1]) {
    assert.ok(AutoMovieGeometryVector3.distance(read(time).root, again(time).root) < 1e-12, `${time} s root`);
    assert.ok(Math.abs(read(time).yaw - again(time).yaw) < 1e-12, `${time} s yaw`);
  }
  assert.ok(AutoMovieGeometryVector3.distance(read(0.5).root, read(0.5001).root) < 1e-3);
  // Ends at rest: the first and last keys have zero tangent.
  assert.ok(AutoMovieGeometryVector3.distance(read(0).root, read(0.001).root) < 1e-5);
});

test("keys is refused through the compiler for keys out of order, a limb goal that moves and a joint past its range", async (): Promise<void> => {
  const { context } = await standing();
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const second: IAutoMovieMotionHumanPosture = { ...entry, joints: { ...entry.joints, head: [20, 0, 0] } };
  for (const [keys, axis] of [
    [[{ time: "start" as const, posture: entry }, { time: "start" as const, posture: second }], "keys[1].time"],
    [[
      { time: "start" as const, posture: entry },
      {
        time: "end" as const,
        posture: {
          ...second,
          limbs: {
            ...second.limbs,
            leftArm: { point: { x: 0.3, y: 1.1, z: 0.3 }, bend: { x: 0.35, y: 1.1, z: 0.1 } },
          },
        },
      },
    ], "keys[1].posture.limbs"],
    [[
      { time: "start" as const, posture: entry },
      { time: "end" as const, posture: { ...second, joints: { ...second.joints, head: [200, 0, 0] } } },
    ], "keys[1].posture"],
  ] as const) {
    const finding = refusal(compileBase(context, ONE_SECOND, "poseKeys", AutoMovieMotionHumanPose.keys({ keys })));
    assert.equal(finding.kind, "parameter");
    assert.equal(finding.axis, axis);
  }
});

test("root declares keys that write only the root channel: the compiled body follows them, faster off a key with a velocity", async (): Promise<void> => {
  const { body, context } = await standing();
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const at = (z: number): IAutoMovieMotionHumanPosture => ({ ...entry, root: { x: 0, y: entry.root.y, z } });
  const declared = AutoMovieMotionHumanPose.root<"move" | "start" | "end">({
    frame: "world",
    keys: [
      { time: "start", posture: at(0) },
      { time: "end", posture: at(1) },
    ],
  });
  assert.deepEqual(declared.props.channels, ["root"]);
  const read = reader(body, context, requireMotionValue(compileBase(context, ONE_SECOND, "poseKeys", declared)));
  assert.ok(Math.abs(read(0).root.z) < 1e-9 && Math.abs(read(0).root.y - entry.root.y) < 1e-9);
  assert.ok(Math.abs(read(1).root.z - 1) < 1e-9 && Math.abs(read(1).root.y - entry.root.y) < 1e-9);
  // The joints keep the entered posture's angles.
  assert.deepEqual(read(0.5).joints.head, entry.joints.head);
  const pushed = reader(body, context, requireMotionValue(compileBase(context, ONE_SECOND, "poseKeys", AutoMovieMotionHumanPose.root<"move" | "start" | "end">({
    frame: "world",
    keys: [
      { time: "start", posture: at(0), velocity: { x: 0, y: 0, z: 3 } },
      { time: "end", posture: at(1) },
    ],
  }))));
  assert.ok(pushed(0.01).root.z > read(0.01).root.z);
  // Stated over the entry, the keys move with where the body entered.
  const moved = motionActionContext(body, {}, { at: { x: 2, y: 0, z: 0 } });
  const origin: IAutoMovieMotionHumanPosture = { ...entry, root: { x: 0, y: 0, z: 0 }, yaw: 0 };
  const entryFrame = reader(body, moved, requireMotionValue(compileBase(moved, ONE_SECOND, "poseKeys", AutoMovieMotionHumanPose.root<"move" | "start" | "end">({
    frame: "entry",
    keys: [
      { time: "start", posture: origin },
      { time: "end", posture: { ...origin, root: { x: 0, y: 0, z: 0.5 } } },
    ],
  }))));
  assert.ok(Math.abs(entryFrame(1).root.x - moved.entry.posture.root.x) < 1e-6);
  assert.ok(Math.abs(entryFrame(1).root.z - moved.entry.posture.root.z - 0.5) < 1e-6);
});

test("root is refused through the compiler for keys out of order", async (): Promise<void> => {
  const { context } = await standing();
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const finding = refusal(compileBase(context, ONE_SECOND, "poseKeys", AutoMovieMotionHumanPose.root<"move" | "start" | "end">({
    frame: "world",
    keys: [
      { time: "start", posture: entry },
      { time: "start", posture: { ...entry, root: { ...entry.root, z: 1 } } },
    ],
  })));
  assert.equal(finding.kind, "parameter");
  assert.equal(finding.axis, "keys[1].time");
});

test("prepareRest reads the support height under the posture, ignores its root and follows the support frame", async (): Promise<void> => {
  const { context } = await standing();
  const support = (y: number) => ({
    type: "world" as const,
    transform: { position: { x: 0, y, z: 0 }, rotation: identity },
  });
  const rest = requireMotionValue(AutoMovieMotionHumanPose.prepareRest(context, { support: support(0) }));
  const posture: IAutoMovieMotionHumanPosture = context.entry.posture;
  const height = rest(posture);
  // Standing on the floor, the root rests near where the entry stands it.
  assert.ok(Math.abs(height - posture.root.y) < 0.05, `${height} vs ${posture.root.y}`);
  assert.ok(Math.abs(rest({ ...posture, root: { ...posture.root, y: posture.root.y + 10 } }) - height) < 1e-12);
  const raised = requireMotionValue(AutoMovieMotionHumanPose.prepareRest(context, { support: support(0.5) }));
  assert.ok(Math.abs(raised(posture) - height - 0.5) < 1e-12);
  const missing = AutoMovieMotionHumanPose.prepareRest(context, {
    support: { type: "site", entity: "missing", site: "top" },
  });
  assert.equal(missing.success, false);
  assert.equal(missing.value, null);
  assert.ok(missing.errors.length > 0);
});

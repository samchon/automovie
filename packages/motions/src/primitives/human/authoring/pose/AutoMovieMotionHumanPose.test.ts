import assert from "node:assert/strict";
import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieVector3,
} from "@automovie/interface";
import { test } from "vitest";

import { evaluatorPrepareRead } from "../../../../internal/evaluator/evaluatorPrepareRead";
import { preparedMotion } from "../../../../internal/test/motions/preparedMotion";
import { prepareAuthoredHumanPhaseSequenceResult } from "../../../../internal/phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import { humanFixtureBody } from "../../../../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../../../../internal/test/motions/motionActionContext";
import { readMotionFinding } from "../../../../internal/test/motions/readMotionFinding";
import { requireMotionValue } from "../../../../internal/test/motions/requireMotionValue";
import { AutoMovieMotionHumanEvaluator } from "../../perform/AutoMovieMotionHumanEvaluator";
import { AutoMovieMotionHumanPhases } from "../timing/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanPose } from "./AutoMovieMotionHumanPose";

/** The average man standing, the context every prepared reader is bound to. */
async function standing() {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  return { body, context: motionActionContext(body, {}) };
}

test("a planted foot stays on its goal while the root is lowered to reach it", async () => {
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
    const shown = bones[AutoMovieCoreBoneIndex[`${side}Foot`]]!.worldPosition;
    assert.ok(AutoMovieCoreVector3.distance(shown, goal) < AutoMovieCoreFilmTolerance.SITE, `${side}`);
  }
});

test("the hip reader puts both hip joints where the resolved posture shows them", async () => {
  const { body, context } = await standing();
  const posture: IAutoMovieMotionHumanPosture = { ...context.entry.posture, yaw: 40 };
  const hips = AutoMovieMotionHumanPose.prepareHips(context)(posture);
  const bones = body.poseResolution.resolveMap(AutoMovieMotionHumanPose.prepareResolve(context)(posture));
  for (const side of ["left", "right"] as const)
    assert.ok(
      AutoMovieCoreVector3.distance(hips[side], bones[AutoMovieCoreBoneIndex[`${side}UpperLeg`]]!.worldPosition) <
        AutoMovieCoreFilmTolerance.SITE,
      side,
    );
});

test("a carried posture turns and moves with its frame, its heading included", async () => {
  const { context } = await standing();
  const turn = AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  const posture: IAutoMovieMotionHumanPosture = {
    ...context.entry.posture,
    root: { x: 1, y: context.entry.posture.root.y, z: 0 },
    yaw: 10,
  };
  const carry = AutoMovieMotionHumanPose.prepareCarry(posture, { position: { x: 0, y: 0, z: 0 }, rotation: turn(0) });
  const moved = carry({ position: { x: 0, y: 2, z: 0 }, rotation: turn(90) });
  assert.ok(AutoMovieCoreVector3.distance(moved.root, { x: 0, y: posture.root.y + 2, z: -1 }) < 1e-9);
  assert.ok(Math.abs(moved.yaw - 100) < 1e-9);
});

test("a sampled trajectory follows its value within tolerance and holds its ends", (): void => {
  const sample = (t: number): number[] => [Math.sin(3 * t), t * t];
  const read = AutoMovieMotionHumanPose.trajectory({ start: 0, end: 2, sample });
  for (let t: number = 0; t <= 2; t += 1 / 500)
    sample(t).forEach((value: number, i: number): void =>
      assert.ok(Math.abs(read(t)[i]! - value) <= AutoMovieCoreFilmTolerance.REFINEMENT, `${t} s`),
    );
  assert.deepEqual(read(-1), read(0));
  assert.deepEqual(read(3), read(2));
});

test("exercise shapes stated by joints and lift move the entry root by the lift", async () => {
  const { context } = await standing();
  const phases = requireMotionValue(
    prepareAuthoredHumanPhaseSequenceResult(context, {
      phases: [{ name: "up", length: 0.5, fixed: true, event: false }, { name: "top", length: 0.5, fixed: true }],
    }),
  );
  const root = (lift: number): number => {
    const posture = { pitch: 0, roll: 0, yaw: 0, joints: {} };
    const part = requireMotionValue(
      AutoMovieMotionHumanPose.exercise(context, {
        phases,
        keys: [
          { time: "up", posture: { ...posture, lift: 0 } },
          { time: "top", posture: { ...posture, lift } },
          { time: "end", posture: { ...posture, lift } },
        ],
      }),
    );
    const read = evaluatorPrepareRead(context.body, { ...preparedMotion.of(part.tracks), end: 1 });
    // The second shape is reached at its instant, the start of its phase.
    return read(0.5, [], undefined, context.entry.posture).root.y;
  };
  const still: number = root(0);
  assert.ok(Math.abs(still - context.entry.posture.root.y) < AutoMovieCoreFilmTolerance.SITE);
  assert.ok(root(0.1) > still);
  assert.ok(Math.abs(root(0.2) - still - 2 * (root(0.1) - still)) < AutoMovieCoreFilmTolerance.SITE);
});

test("added wrist angles reach the requested clinical value while the body holds", async () => {
  const { body, context } = await standing();
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const phases = requireMotionValue(
    prepareAuthoredHumanPhaseSequenceResult(context, {
      phases: [
        { name: "raise", length: 0.5, fixed: true, event: false },
        { name: "hold", length: 0.5, fixed: true },
      ],
    }),
  );
  const part = requireMotionValue(
    AutoMovieMotionHumanPose.add(context, {
      phases,
      start: "start",
      end: "end",
      angles: { leftHand: [25, -10, 0] },
    }),
  );
  const read = evaluatorPrepareRead(body, { ...preparedMotion.of(part.tracks), end: 1 });
  const shown = read(0.75, [], undefined, entry);
  const hold = entry.joints.leftHand ?? [0, 0, 0];
  assert.ok(Math.abs((shown.joints.leftHand?.[0] ?? 0) - (hold[0]! + 25)) < 1e-6, "wrist flexion");
  assert.ok(Math.abs((shown.joints.leftHand?.[1] ?? 0) - (hold[1]! - 10)) < 1e-6, "wrist abduction");
});

test("added ankle angles reach the requested clinical value while the body holds", async () => {
  const { body, context } = await standing();
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const phases = requireMotionValue(
    prepareAuthoredHumanPhaseSequenceResult(context, {
      phases: [
        { name: "lower", length: 0.5, fixed: true, event: false },
        { name: "hold", length: 0.5, fixed: true },
      ],
    }),
  );
  const part = requireMotionValue(
    AutoMovieMotionHumanPose.add(context, {
      phases,
      start: "start",
      end: "end",
      angles: { leftFoot: [8, 0, 0] },
    }),
  );
  const read = evaluatorPrepareRead(body, { ...preparedMotion.of(part.tracks), end: 1 });
  const shown = read(0.75, [], undefined, entry);
  const hold = entry.joints.leftFoot ?? [0, 0, 0];
  assert.ok(Math.abs((shown.joints.leftFoot?.[0] ?? 0) - (hold[0]! + 8)) < 1e-6, "ankle flexion");
});

test("the baseline pose readers stay callable beside the declared form", (): void => {
  const turned = AutoMovieMotionHumanPose.heading({ yaw: 90, pitch: 0, roll: 0 });
  const ahead = AutoMovieCoreQuaternion.rotateVector(turned, { x: 0, y: 0, z: 1 });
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

  // On the back, the body's long axis (+Y) lies level and the chest faces up.
  const supine = AutoMovieMotionHumanPose.heading(AutoMovieMotionHumanPose.lying({ yaw: 0, turn: 0 }));
  const along = AutoMovieCoreQuaternion.rotateVector(supine, { x: 0, y: 1, z: 0 });
  assert.ok(Math.abs(along.y) < 1e-9);
});

/** A prepared motion over a part's tracks for the evaluator. */
function partMotion(
  part: IAutoMovieMotionHumanPreparedPart,
  end: number,
): Parameters<typeof AutoMovieMotionHumanEvaluator.prepareRead>[1] {
  return { ...preparedMotion.part(), tracks: part.tracks, end, interrupts: {} };
}

test("keys and root hold authored values at their instants and stay deterministic", async (): Promise<void> => {
  const { body, context } = await standing();
  const phases = requireMotionValue(
    AutoMovieMotionHumanPhases.sequenceResult(context, {
      phases: [{ name: "move", length: 1, fixed: true, event: false }],
    }),
  );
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
  const keys = AutoMovieMotionHumanPose.keys(context, {
    phases,
    keys: [
      { time: "start", posture: first },
      { time: "end", posture: second },
    ],
  });
  const part = requireMotionValue(keys);
  const readStart = AutoMovieMotionHumanEvaluator.prepareRead(body, partMotion(part, 1));
  const startRoot = readStart(0, [], undefined, entry).root;
  const startHead = readStart(0, [], undefined, entry).joints.head?.[0] ?? 0;
  const endRoot = readStart(1, [], undefined, entry).root;
  const endView = readStart(1, [], undefined, entry);
  const endHead = endView.joints.head?.[0] ?? 0;
  assert.ok(Math.abs(startRoot.x) < 1e-9 && Math.abs(endRoot.x - 0.4) < 1e-9);
  assert.ok(Math.abs(endRoot.y - (entry.root.y + 0.1)) < 1e-9);
  assert.ok(Math.abs(endView.yaw - 30) < 1e-9);
  assert.ok(Math.abs(startHead) < 1e-9 && Math.abs(endHead - 20) < 1e-9);

  const again = AutoMovieMotionHumanPose.keys(context, {
    phases,
    keys: [
      { time: "start", posture: first },
      { time: "end", posture: second },
    ],
  });
  const readAgain = AutoMovieMotionHumanEvaluator.prepareRead(body, partMotion(requireMotionValue(again), 1));
  for (const time of [0, 0.25, 0.5, 0.75, 1]) {
    const a = readStart(time, [], undefined, entry);
    const b = readAgain(time, [], undefined, entry);
    assert.ok(AutoMovieCoreVector3.distance(a.root, b.root) < 1e-12, `${time} s root`);
    assert.ok(Math.abs(a.yaw - b.yaw) < 1e-12, `${time} s yaw`);
  }
  const near = readStart(0.5, [], undefined, entry).root;
  const next = readStart(0.5001, [], undefined, entry).root;
  assert.ok(AutoMovieCoreVector3.distance(near, next) < 1e-3);

  for (const [props, path] of [
    [{ phases, keys: [{ time: "start" as const, posture: first }] }, "keys"],
    [{
      phases,
      keys: [
        { time: "start" as const, posture: first },
        { time: "start" as const, posture: second },
      ],
    }, "keys[1].time"],
    [{
      phases,
      keys: [
        { time: "start" as const, posture: first },
        {
          time: "end" as const,
          posture: {
            ...second,
            limbs: {
              ...second.limbs,
              leftArm: {
                point: { x: 0.3, y: 1.1, z: 0.3 },
                bend: { x: 0.35, y: 1.1, z: 0.1 },
              },
            },
          },
        },
      ],
    }, "keys[1].posture.limbs"],
    [{
      phases,
      keys: [
        { time: "start" as const, posture: first },
        {
          time: "end" as const,
          posture: {
            ...second,
            joints: { ...second.joints, head: [200, 0, 0] },
          },
        },
      ],
    }, "keys[1].posture"],
  ] as const) {
    const finding = readMotionFinding(AutoMovieMotionHumanPose.keys(context, props));
    assert.equal(finding.kind, "parameter");
    assert.equal(finding.axis, path);
  }

  const identity = { x: 0, y: 0, z: 0, w: 1 };
  const rootPart = requireMotionValue(
    AutoMovieMotionHumanPose.root(context, {
      phases,
      frame: "world",
      keys: [
        { time: "start", root: { position: { x: 0, y: 1, z: 0 }, rotation: identity } },
        {
          time: "end",
          root: { position: { x: 0, y: 1, z: 1 }, rotation: identity },
        },
      ],
    }),
  );
  const readRoot = AutoMovieMotionHumanEvaluator.prepareRead(body, partMotion(rootPart, 1));
  const root0 = readRoot(0, [], undefined, entry).root;
  const root1 = readRoot(1, [], undefined, entry).root;
  assert.ok(Math.abs(root0.z) < 1e-9 && Math.abs(root0.y - 1) < 1e-9);
  assert.ok(Math.abs(root1.z - 1) < 1e-9 && Math.abs(root1.y - 1) < 1e-9);
  const shifted = requireMotionValue(
    AutoMovieMotionHumanPose.root(context, {
      phases,
      frame: "world",
      keys: [
        {
          time: "start",
          root: { position: { x: 0, y: 1, z: 0 }, rotation: identity },
          velocity: { x: 0, y: 0, z: 3 },
        },
        { time: "end", root: { position: { x: 0, y: 1, z: 1 }, rotation: identity } },
      ],
    }),
  );
  const readShifted = AutoMovieMotionHumanEvaluator.prepareRead(body, partMotion(shifted, 1));
  assert.ok(readShifted(0.01, [], undefined, entry).root.z > readRoot(0.01, [], undefined, entry).root.z);

  for (const [keys, path] of [
    [{ phases, keys: [{ time: "start" as const, root: { position: { x: 0, y: 1, z: 0 }, rotation: identity } }] }, "keys"],
    [{
      phases,
      keys: [
        { time: "start" as const, root: { position: { x: 0, y: 1, z: 0 }, rotation: identity } },
        { time: "start" as const, root: { position: { x: 0, y: 1, z: 1 }, rotation: identity } },
      ],
    }, "keys[1].time"],
  ] as const) {
    const finding = readMotionFinding(AutoMovieMotionHumanPose.root(context, keys));
    assert.equal(finding.kind, "parameter");
    assert.equal(finding.axis, path);
  }
});

test("prepareRest reads the support height under the posture and follows the support frame", async (): Promise<void> => {
  const { context } = await standing();
  const identity = { x: 0, y: 0, z: 0, w: 1 };
  const support = (y: number) => ({
    type: "world" as const,
    transform: { position: { x: 0, y, z: 0 }, rotation: identity },
  });
  const rest = requireMotionValue(
    AutoMovieMotionHumanPose.prepareRest(context, { support: support(0) }),
  );
  const posture: IAutoMovieMotionHumanPosture = context.entry.posture;
  const height = rest(posture);
  assert.ok(Number.isFinite(height));
  const ignoredRoot = rest({ ...posture, root: { ...posture.root, y: posture.root.y + 10 } });
  assert.ok(Math.abs(ignoredRoot - height) < 1e-12);
  const raised = requireMotionValue(
    AutoMovieMotionHumanPose.prepareRest(context, { support: support(0.5) }),
  );
  assert.ok(Math.abs(raised(posture) - height - 0.5) < 1e-12);
  assert.ok(Math.abs(rest(posture) - height) < 1e-12);
  const missing = AutoMovieMotionHumanPose.prepareRest(context, {
    support: { type: "site", entity: "missing", site: "top" },
  });
  assert.equal(missing.success, false);
  assert.equal(missing.value, null);
  assert.ok(missing.errors.length > 0);
});

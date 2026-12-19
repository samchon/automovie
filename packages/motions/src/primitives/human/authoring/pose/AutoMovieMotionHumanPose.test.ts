import assert from "node:assert/strict";
import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture, IAutoMovieVector3 } from "@automovie/interface";
import { test } from "vitest";

import { evaluatorPrepareRead } from "../../../../internal/evaluator/evaluatorPrepareRead";
import { preparedMotion } from "../../../../internal/test/motions/preparedMotion";
import { prepareAuthoredHumanPhaseSequenceResult } from "../../../../internal/phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import { humanFixtureBody } from "../../../../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../../../../internal/test/motions/motionActionContext";
import { requireMotionValue } from "../../../../internal/test/motions/requireMotionValue";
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

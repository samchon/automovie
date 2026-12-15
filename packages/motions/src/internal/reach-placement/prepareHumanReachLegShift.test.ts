import { vclose } from "@automovie/config";
import { AutoMovieCoreBoneIndex, AutoMovieCoreFilmTolerance } from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanFoot, AutoMovieMotionHumanPhases, AutoMovieMotionHumanPosture } from "../../index";
import { reachLeg } from "../reach/reachLeg";
import { prepareHumanBeneathObservation } from "../reference-frames/prepareHumanBeneathObservation";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { refineHumanLegBase } from "./prepare-human-reach-leg-shift/refineHumanLegBase";
import { prepareAutomaticLegBase } from "./prepareAutomaticLegBase";
import { projectVirtualShin } from "./projectVirtualShin";

test("a virtual shin mark retains bearing and reserves space without moving a nearer point", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const entry: IAutoMovieResolvedBones = body.poseResolution.resolveMap(motionActionContext(body, {}).entry.pose);
  const hip: IAutoMovieVector3 = entry[AutoMovieCoreBoneIndex.rightUpperLeg]!.worldPosition;
  const knee: IAutoMovieVector3 = entry[AutoMovieCoreBoneIndex.rightLowerLeg]!.worldPosition;
  const ankle: IAutoMovieVector3 = entry[AutoMovieCoreBoneIndex.rightFoot]!.worldPosition;
  const reserve: number = 0.02;
  const radius: number = Math.hypot(knee.x - hip.x, knee.y - hip.y, knee.z - hip.z)
    + Math.hypot(ankle.x - knee.x, ankle.y - knee.y, ankle.z - knee.z) / 2 - reserve;
  const near: IAutoMovieVector3 = { x: 0, y: 0, z: 0.5 };
  assert.equal(projectVirtualShin(body, "right", 0.5, 0, near, reserve), near);
  const level: IAutoMovieVector3 = projectVirtualShin(body, "right", 0.5, 0, { x: 3, y: 0, z: 4 }, reserve);
  assert.ok(vclose(level, { x: radius * 0.6, y: 0, z: radius * 0.8 }, 1e-12));
  const high: IAutoMovieVector3 = projectVirtualShin(body, "right", 0.5, 0, { x: 3, y: 10, z: 4 }, reserve);
  assert.ok(Math.abs(Math.hypot(high.x, high.y, high.z) - radius) < 1e-12);
  assert.ok(Math.abs(high.x * 4 - high.z * 3) < 1e-12);
  assert.ok(high.y > 0 && high.y < radius / 2);
});

test("a support residual uses bounded local probes on the hip sphere and rejects a blocked pivot", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const base: IAutoMovieMotionHumanPosture = motionActionContext(body, {}).entry.posture;
  const hip: IAutoMovieVector3 = base.root;
  const mark: IAutoMovieVector3 = { ...hip, z: hip.z + 0.7 };
  const foot: IAutoMovieResolvedBone = body.poseResolution.resolveMap(
    AutoMovieMotionHumanPosture.prepareDisplay(body)(base),
  )[AutoMovieCoreBoneIndex.leftFoot]!;
  const displaced: IAutoMovieResolvedBone = {
    ...foot, worldPosition: { ...foot.worldPosition, x: foot.worldPosition.x + 0.01 },
  };
  let reads: number = 0;
  const changed: IAutoMovieMotionHumanPosture | undefined = refineHumanLegBase(
    base, hip, mark, foot, displaced,
    (pose: IAutoMovieMotionHumanPosture): IAutoMovieResolvedBone => {
      ++reads;
      const { x, y, z }: IAutoMovieVector3 = pose.root;
      assert.ok(Math.abs(Math.hypot(x - mark.x, y - mark.y, z - mark.z) - 0.7) < 1e-12);
      return {
        ...displaced,
        worldPosition: { ...displaced.worldPosition, x: displaced.worldPosition.x + x - hip.x },
      };
    },
  );
  assert.ok(changed);
  assert.ok(Math.abs(changed.root.x - hip.x + 0.01) <= AutoMovieCoreFilmTolerance.REFINEMENT);
  assert.equal(reads, 6);
  reads = 0;
  // A piecewise pivot increases its slope past a travel of 1 mm. The
  // full linear step overshoots. The single halfway read recovers it.
  const midpoint: IAutoMovieMotionHumanPosture | undefined = refineHumanLegBase(
    base, hip, mark, foot, displaced,
    (pose: IAutoMovieMotionHumanPosture): IAutoMovieResolvedBone => {
      ++reads;
      const x: number = pose.root.x - hip.x;
      const shift: number = x < -0.001 ? 2.1 * x : x;
      return {
        ...displaced,
        worldPosition: { ...displaced.worldPosition, x: displaced.worldPosition.x + shift },
      };
    },
  );
  assert.ok(midpoint);
  assert.ok(Math.abs(midpoint.root.x - hip.x + 0.005) < 0.0001);
  assert.equal(reads, 7);
  reads = 0;
  assert.equal(refineHumanLegBase(
    base, hip, mark, foot, displaced,
    (): IAutoMovieResolvedBone => { ++reads; return displaced; },
  ), undefined);
  assert.equal(reads, 6);
  reads = 0;
  const tipped: IAutoMovieMotionHumanPosture | undefined = refineHumanLegBase(
    base, hip, mark, foot, displaced,
    (pose: IAutoMovieMotionHumanPosture): IAutoMovieResolvedBone => {
      ++reads;
      assert.ok(Math.abs(pose.pitch - (base.pitch - 8)) <= 1e-12);
      assert.ok(vclose(pose.root, hip, 1e-12));
      return foot;
    },
    8,
  );
  assert.ok(tipped);
  assert.equal(reads, 1);
  assert.equal(refineHumanLegBase(
    base, hip, { ...hip, y: hip.y + 0.7 }, foot, displaced,
    (): never => { throw new Error("vertical reaches have no level tangent"); },
  ), undefined);
});

test("automatic placement preserves the turned support rather than its entry ankle", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
  const phases: NonNullable<ReturnType<typeof AutoMovieMotionHumanPhases.of<never>>["value"]> =
    requireMotionValue(AutoMovieMotionHumanPhases.of(context, { approach: 1, hold: 0.5, release: 1 }));
  const pivot: IAutoMovieMotionHumanPreparedPart = requireMotionValue(AutoMovieMotionHumanFoot.pivot(context, {
    phases, side: "left", point: "ball", yaw: 15, heel: 10, start: "start", end: "contact", back: "end",
  }));
  const fixed: IAutoMovieMotionHumanActionContext = { ...context, beneath: [pivot] };
  const time: number = phases.time("contact");
  const base: IAutoMovieMotionHumanPosture = requireMotionValue(prepareHumanBeneathObservation(fixed)(time));
  const display: ReturnType<typeof AutoMovieMotionHumanPosture.prepareDisplay> =
    AutoMovieMotionHumanPosture.prepareDisplay(body);
  const before: IAutoMovieResolvedBones = body.poseResolution.resolveMap(display(base));
  const hip: IAutoMovieVector3 = before[AutoMovieCoreBoneIndex.rightUpperLeg]!.worldPosition;
  const ankle: IAutoMovieVector3 = before[AutoMovieCoreBoneIndex.leftFoot]!.worldPosition;
  assert.ok(!vclose(ankle, context.entry.feet.left.ankle, AutoMovieCoreFilmTolerance.SITE));
  const mark: IAutoMovieVector3 = { ...hip, z: hip.z + body.measure.thigh + body.measure.shank / 2 + 0.01 };
  // Observe the real FK demand below the placement helper. A full pose
  // projection here would also visit every finger, jaw and eye channel.
  let preparations: number = 0;
  let reads: number = 0;
  const counted: IAutoMovieMotionHumanBody = {
    ...body,
    poseResolution: {
      ...body.poseResolution,
      prepareBones(requested: readonly AutoMovieHumanoidBone[]): IAutoMovieSkeletonPoseResolution.IBoneDemand {
        const demand: IAutoMovieSkeletonPoseResolution.IBoneDemand = body.poseResolution.prepareBones(requested);
        if (!requested.includes("rightUpperLeg") || !requested.includes("leftFoot")) return demand;
        ++preparations;
        return {
          ...demand,
          map(pose: IAutoMoviePose): IAutoMovieResolvedBones {
            ++reads;
            const seen: Set<AutoMovieHumanoidBone> = new Set();
            for (const { bone } of pose.joints) {
              assert.ok(!seen.has(bone), `duplicate projection of ${bone}`);
              assert.ok(["hips", "rightUpperLeg", "leftUpperLeg", "leftLowerLeg", "leftFoot"].includes(bone),
                `unrelated projection of ${bone}`);
              seen.add(bone);
            }
            return demand.map(pose);
          },
        };
      },
    },
  };
  function place(
    input: IAutoMovieMotionHumanActionContext,
    point: IAutoMovieVector3 = mark,
  ): ReturnType<typeof prepareAutomaticLegBase> {
    return prepareAutomaticLegBase({ ...input, body: counted }, "right", base, point, 0.5, 0.005, 0, time, phases.end);
  }
  assert.equal(place(fixed), undefined);
  assert.equal(preparations, 0);
  assert.equal(reads, 0);
  const enabled: IAutoMovieMotionHumanActionContext & { automaticLegBase: "right" } =
    { ...fixed, automaticLegBase: "right" };
  const reachable: IAutoMovieVector3 = { ...hip, z: hip.z + 0.5 };
  assert.equal(place(enabled, reachable), undefined);
  assert.equal(preparations, 1);
  assert.equal(reads, 1);
  // Arm and head channels are independent of both leg chains. Direct
  // posture assembly must not even ask for their clinical angles.
  const unrelated: IAutoMovieMotionHumanPosture = {
    ...base,
    joints: {
      ...base.joints,
      get leftHand(): [number, number, number] { throw new Error("unrelated hand"); },
      get head(): [number, number, number] { throw new Error("unrelated head"); },
    },
  };
  assert.equal(prepareAutomaticLegBase(
    { ...enabled, body: counted }, "right", unrelated, reachable, 0.5, 0.005, 0, time, phases.end,
  ), undefined);
  assert.equal(preparations, 2);
  assert.equal(reads, 2);
  const placed: ReturnType<typeof place> = place(enabled);
  assert.ok(placed);
  assert.equal(preparations, 3);
  assert.equal(reads, 4);
  assert.equal(placed.part.tracks.length, 1);
  assert.equal(placed.part.tracks[0]!.type, "root");
  assert.ok(vclose(placed.posture.root, { ...base.root, z: base.root.z + 0.015 }, 1e-10));
  const after: IAutoMovieResolvedBones = body.poseResolution.resolveMap(display(placed.posture));
  assert.ok(vclose(after[AutoMovieCoreBoneIndex.leftFoot]!.worldPosition, ankle, AutoMovieCoreFilmTolerance.REFINEMENT));
});

test("only an enabled level shift can bring the shin midpoint into reach", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
  const phases: NonNullable<ReturnType<typeof AutoMovieMotionHumanPhases.of<never>>["value"]> =
    requireMotionValue(AutoMovieMotionHumanPhases.of(context, { approach: 1, hold: 0.5, release: 1 }));
  const hip: IAutoMovieVector3 =
    body.poseResolution.resolveMap(context.entry.pose)[AutoMovieCoreBoneIndex.rightUpperLeg]!.worldPosition;
  const radius: number = body.measure.thigh + body.measure.shank / 2;
  const excess: number = 0.02;
  const mark: IAutoMovieVector3 = { ...hip, z: hip.z + radius + excess };
  function plan(position: IAutoMovieVector3, shift?: boolean): ReturnType<typeof reachLeg> {
    return reachLeg(context, {
      side: "right",
      phases,
      ...(shift === undefined ? {} : { shift }),
      stages: [{
        type: "goal",
        start: "contact",
        end: "release",
        touch: true,
        goal: {
          effector: { type: "shin", side: "right", at: 0.5 },
          target: { type: "world", transform: { position, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
        },
      }],
      back: "end",
    });
  }
  for (const fixed of [plan(mark), plan(mark, false)]) {
    assert.ok(!fixed.success);
    assert.equal(fixed.errors[0]!.axis, "goal.effector.shin");
  }
  const impossible: ReturnType<typeof reachLeg> = plan({ ...mark, y: hip.y + radius + 0.01 }, true);
  assert.ok(!impossible.success);
  assert.equal(impossible.errors[0]!.axis, "shift");
  const part: IAutoMovieMotionHumanPreparedPart = requireMotionValue(plan(mark, true));
  const observe: ReturnType<typeof prepareHumanBeneathObservation> =
    prepareHumanBeneathObservation({ ...context, beneath: [part] });
  const display: ReturnType<typeof AutoMovieMotionHumanPosture.prepareDisplay> =
    AutoMovieMotionHumanPosture.prepareDisplay(body);
  const root: IAutoMovieVector3 = context.entry.posture.root;
  for (const time of [phases.time("contact"), phases.time("release")]) {
    const posture: IAutoMovieMotionHumanPosture = requireMotionValue(observe(time));
    // The mark is level with the hip. The minimum translation is the
    // excess plus the same refinement reserve as an ankle reach.
    assert.ok(vclose(posture.root, {
      ...root, z: root.z + excess + AutoMovieCoreFilmTolerance.REFINEMENT,
    }, 1e-10));
    const shown: IAutoMovieResolvedBones = body.poseResolution.resolveMap(display(posture));
    const knee: IAutoMovieVector3 = shown[AutoMovieCoreBoneIndex.rightLowerLeg]!.worldPosition;
    const ankle: IAutoMovieVector3 = shown[AutoMovieCoreBoneIndex.rightFoot]!.worldPosition;
    assert.ok(vclose({
      x: (knee.x + ankle.x) / 2,
      y: (knee.y + ankle.y) / 2,
      z: (knee.z + ankle.z) / 2,
    }, mark, AutoMovieCoreFilmTolerance.SITE));
    assert.ok(vclose(
      shown[AutoMovieCoreBoneIndex.leftFoot]!.worldPosition,
      context.entry.feet.left.ankle,
      AutoMovieCoreFilmTolerance.REFINEMENT,
    ));
  }
});

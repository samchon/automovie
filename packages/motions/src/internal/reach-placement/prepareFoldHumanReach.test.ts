import { nclose, vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreBoneIndex, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanLimits } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanLimits";
import { prepareHumanFrame } from "../reference-frames/prepareHumanFrame";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { observeHumanReach } from "./observeHumanReach";
import { prepareFoldHumanReach } from "./prepareFoldHumanReach";
import { prepareKnee } from "./prepare-human-reach-trajectory-leg/prepareKnee";

const identity = { x: 0, y: 0, z: 0, w: 1 };

describe("prepareFoldHumanReach", async () => {
  const body = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {});
  const contactAt = { x: -0.22, y: 1.18, z: 0.32 };
  const frame = (): IAutoMovieRigidTransform => ({
    position: contactAt,
    rotation: identity,
  });
  const toward = () => ({ x: -0.45, y: 0.95, z: 0.1 });

  test("the implicit knee uses one live yaw per posture and never reads seconds as degrees", (): void => {
    const knee: ReturnType<typeof prepareKnee> = prepareKnee(context, "right", undefined);
    const rest: IAutoMovieVector3 = body.rest[AutoMovieCoreBoneIndex.rightLowerLeg]!;
    let reads: number = 0;
    let angle: number = 90;
    const pose: IAutoMovieMotionHumanPosture = {
      ...context.entry.posture,
      root: { x: 2, y: 3, z: 4 },
      get yaw(): number { ++reads; return angle; },
    };
    for (const time of [0, 0.6, 0.125, 0.6]) {
      assert.ok(vclose(knee(pose, time), { x: 3 + rest.z, y: 3 + rest.y, z: 4 - rest.x }, 1e-12));
    }
    angle = -90;
    assert.ok(vclose(requireMotionValue(observeHumanReach(knee, pose, 0.6)), {
      x: 1 - rest.z, y: 3 + rest.y, z: 4 + rest.x,
    }, 1e-12));
    assert.equal(reads, 5);
  });

  test("one link binding follows changed postures at the same and shuffled seconds", (): void => {
    let bindings: number = 0;
    const instrumented: IAutoMovieMotionHumanActionContext = {
      ...context,
      body: {
        ...body,
        poseResolution: {
          ...body.poseResolution,
          prepareBones(names: readonly AutoMovieHumanoidBone[]): IAutoMovieSkeletonPoseResolution.IBoneDemand {
            if (names.length === 1 && names[0] === "rightUpperLeg") ++bindings;
            return body.poseResolution.prepareBones(names);
          },
        },
      },
    };
    const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
    const hip: IAutoMovieVector3 = requireMotionValue(
      prepareHumanFrame(context, { type: "link", link: "rightUpperLeg" })((): IAutoMovieMotionHumanPosture => entry).at(0),
    ).position;
    const lowered: IAutoMovieMotionHumanPosture = {
      ...entry, root: { ...entry.root, y: entry.root.y - body.measure.thigh },
    };
    const knee: IAutoMovieVector3 = { ...hip, z: hip.z + body.measure.thigh };
    const transform: IAutoMovieRigidTransform = { position: knee, rotation: identity };
    let targets: number = 0;
    const folded: ReturnType<typeof prepareFoldHumanReach> = prepareFoldHumanReach(
      instrumented,
      {
        side: "right", shape: "relaxed", fold: 0,
        goal: { effector: { type: "knee", side: "right" }, target: { type: "world", transform } },
        opening: 0, contact: 0.5, back: 0, uses: [], variations: [],
      },
      "leg", 0,
      (): IAutoMovieRigidTransform => { ++targets; return transform; },
      undefined,
    );
    for (let i: number = 0; i < 32; ++i) {
      const moved: boolean = i % 2 !== 0;
      const pose: IAutoMovieMotionHumanPosture = moved ? lowered : entry;
      const time: number = i % 4 < 2 ? 0.5 : 0.125;
      const goal: IAutoMovieHumanLimbGoal = i % 3 === 0
        ? requireMotionValue(observeHumanReach(folded.read, pose, time))
        : folded.read(pose, time);
      const diagonal: number = body.measure.shank / Math.SQRT2;
      assert.ok(vclose(goal.point, {
        x: knee.x, y: knee.y + (moved ? diagonal : 0),
        z: knee.z + (moved ? diagonal : body.measure.shank),
      }, 1e-12));
      assert.equal(targets, i + 1);
      assert.equal(bindings, 1);
    }
  });

  test("places an elbow goal directly on the contact at maximum flexion and backs off a forearm goal by share * forearm", () => {
    const target = { type: "world" as const, transform: frame() };
    const elbowFold = prepareFoldHumanReach(
      context,
      {
        side: "right",
        goal: { effector: { type: "elbow", side: "right" }, target },
        shape: "fist",
        opening: 0,
        contact: 0.5,
        back: 0,
        uses: [],
        variations: [],
      },
      "arm",
      0,
      frame,
      toward,
    );
    assert.equal(elbowFold.uses.length, 0);
    const elbowGoal = elbowFold.read(context.entry.posture, 0.5);
    assert.equal(elbowGoal.elbow, "placed");
    assert.ok(vclose(elbowGoal.bend, contactAt, 1e-12));
    assert.ok(
      nclose(
        AutoMovieCoreVector3.distance(elbowGoal.point, elbowGoal.bend),
        body.measure.forearm,
        1e-12,
      ),
    );

    const forearmFold = prepareFoldHumanReach(
      context,
      {
        side: "right",
        goal: { effector: { type: "forearm", side: "right", at: 0.4 }, target },
        shape: "flat",
        opening: 0,
        contact: 0.5,
        back: 0,
        uses: [],
        variations: [],
      },
      "arm",
      0.4,
      frame,
      toward,
    );
    assert.equal(forearmFold.uses.length, 1);
    assert.equal(forearmFold.uses[0]!.key, "reach.margin");
    const forearmGoal = forearmFold.read(context.entry.posture, 0.5);
    assert.equal(forearmGoal.elbow, undefined);
    assert.ok(
      nclose(
        AutoMovieCoreVector3.distance(contactAt, forearmGoal.bend),
        0.4 * body.measure.forearm,
        1e-12,
      ),
    );
    assert.ok(
      nclose(
        AutoMovieCoreVector3.distance(forearmGoal.point, forearmGoal.bend),
        body.measure.forearm,
        1e-12,
      ),
    );
  });

  test("an oblique shin target lies on the actual segment between knee and ankle", () => {
    const hip = requireMotionValue(prepareHumanFrame(context, { type: "link", link: "rightUpperLeg" })(
      (): IAutoMovieMotionHumanPosture => context.entry.posture,
    ).at(0.5)).position;
    // A known right angle. The thigh points forward and the shank down.
    const knee = { ...hip, z: hip.z + body.measure.thigh };
    const ankle = { ...knee, y: knee.y - body.measure.shank };
    const mark = { ...knee, y: knee.y - 0.7 * body.measure.shank };
    const transform = { position: mark, rotation: identity };
    const folded = prepareFoldHumanReach(context, {
      side: "right",
      goal: {
        effector: { type: "shin", side: "right", at: 0.7 },
        target: { type: "world", transform },
      },
      shape: "relaxed",
      opening: 0,
      contact: 0.5,
      back: 0,
      uses: [],
      variations: [],
    }, "leg", 0.7, () => transform, () => knee);
    const goal = folded.read(context.entry.posture, 0.5);
    assert.ok(vclose(goal.bend, knee, 1e-12));
    assert.ok(vclose(goal.point, ankle, 1e-12));
    assert.ok(vclose(AutoMovieCoreVector3.prepareLerp(goal.bend, goal.point)(0.7), mark, 1e-12));
  });

  test("refuses exact shin contacts on either side of the triangle's reachable interval", () => {
    const hip = requireMotionValue(prepareHumanFrame(context, { type: "link", link: "rightUpperLeg" })(
      (): IAutoMovieMotionHumanPosture => context.entry.posture,
    ).at(0.5)).position;
    const near: number = Math.abs(body.measure.thigh - 0.7 * body.measure.shank);
    const far: number = body.measure.thigh + 0.7 * body.measure.shank;
    for (const distance of [near - 0.001, near + 0.001, far - 0.001, far + 0.001]) {
      const position: IAutoMovieVector3 = { ...hip, z: hip.z + distance };
      const transform: IAutoMovieRigidTransform = { position, rotation: identity };
      const folded = prepareFoldHumanReach(context, {
        side: "right",
        goal: {
          effector: { type: "shin", side: "right", at: 0.7 },
          target: { type: "world", transform },
        },
        shape: "relaxed", opening: 0, contact: 0.5, back: 0, uses: [], variations: [],
      }, "leg", 0.7, () => transform, () => ({ ...hip, y: hip.y + 1 }));
      const result = observeHumanReach(folded.read, context.entry.posture, 0.5);
      if (distance < near || distance > far) {
        assert.ok(!result.success);
        assert.equal(result.errors[0]!.kind, "reach");
        assert.equal(result.errors[0]!.axis, "goal.effector.shin");
      } else {
        assert.ok(result.success);
        const { bend, point } = result.value;
        assert.ok(nclose(AutoMovieCoreVector3.distance(hip, bend), body.measure.thigh, 1e-10));
        assert.ok(nclose(AutoMovieCoreVector3.distance(bend, point), body.measure.shank, 1e-10));
        assert.ok(vclose(AutoMovieCoreVector3.prepareLerp(bend, point)(0.7), position, 1e-10));
      }
    }
  });

  test("hangs a raised knee goal's shank at a stated fold below the thigh and reads no margin for a folded shin goal", () => {
    const hip: IAutoMovieVector3 = requireMotionValue(prepareHumanFrame(context, { type: "link", link: "rightUpperLeg" })(
      (): IAutoMovieMotionHumanPosture => context.entry.posture,
    ).at(0.5)).position;
    // The knee a thigh ahead of the hip, level with it, as a check raises it.
    const kneeAt = { ...hip, z: hip.z + body.measure.thigh };
    const kneeFrame = (): IAutoMovieRigidTransform => ({
      position: kneeAt,
      rotation: identity,
    });
    const target = { type: "world" as const, transform: kneeFrame() };
    function kneeGoal(fold?: number) {
      return prepareFoldHumanReach(
        context,
        {
          side: "right",
          goal: { effector: { type: "knee", side: "right" }, target },
          ...(fold === undefined ? {} : { fold }),
          shape: "relaxed",
          opening: 0,
          contact: 0.5,
          back: 0,
          uses: [],
          variations: [],
        },
        "leg",
        0,
        kneeFrame,
        undefined,
      );
    }
    const knee = kneeGoal(90);
    assert.equal(knee.uses.length, 0);
    const goal = knee.read(context.entry.posture, 0.5);
    assert.equal(goal.bendPlaced, true);
    assert.ok(vclose(goal.bend, kneeAt, 1e-12));
    // A level thigh's back faces down: the right angle hangs the shank plumb.
    assert.ok(
      vclose(
        AutoMovieCoreVector3.subtract(goal.point, goal.bend),
        { x: 0, y: -body.measure.shank, z: 0 },
        1e-12,
      ),
      "the shank hangs plumb below the level thigh",
    );
    // The range end folds the shank back under the thigh, toward the buttock.
    const flexion: number =
      AutoMovieMotionHumanLimits.of(context).joints.rightLowerLeg!.flexion!.maximum;
    const folded = kneeGoal().read(context.entry.posture, 0.5);
    const radians: number = (flexion * Math.PI) / 180;
    assert.ok(
      vclose(
        AutoMovieCoreVector3.subtract(folded.point, folded.bend),
        {
          x: 0,
          y: -Math.sin(radians) * body.measure.shank,
          z: Math.cos(radians) * body.measure.shank,
        },
        1e-12,
      ),
      "the full fold tucks the heel under the thigh",
    );

    const shin = prepareFoldHumanReach(
      context,
      {
        side: "right",
        goal: { effector: { type: "shin", side: "right", at: 0.5 }, target },
        fold: 90,
        shape: "relaxed",
        opening: 0,
        contact: 0.5,
        back: 0,
        uses: [],
        variations: [],
      },
      "leg",
      0.5,
      kneeFrame,
      undefined,
    );
    assert.equal(shin.uses.length, 0, "a stated fold reads no reach margin");
  });
});

import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionTargetPerson,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanPosture } from "../../posture/AutoMovieMotionHumanPosture";
import { prepareStandPosture } from "../locomotion/prepareStandPosture";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { syntheticHumanPlan } from "../test/motions/synthetic/syntheticHumanPlan";
import { prepareHumanFrameReader } from "./prepareHumanFrameReader";
import { resolveHumanReferenceTarget } from "./resolveHumanReferenceTarget";

describe("resolveHumanReferenceTarget", () => {
  test("the inward wrist gives equal leverage along the displayed reach and away from the trunk", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("f-small");
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {}, { yaw: 130 });
    const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(context.entry.pose);
    const right: IAutoMovieVector3 = bones[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition;
    const left: IAutoMovieVector3 = bones[AutoMovieEngineBoneIndex.leftUpperArm]!.worldPosition;
    const across: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(left, right);
    const reach: IAutoMovieVector3 = { x: 0.27, y: 0, z: -0.3 };
    const result: ReturnType<typeof resolveHumanReferenceTarget> = resolveHumanReferenceTarget(context, {
      target: { kind: "point", frame: "world", at: { x: right.x + reach.x, y: 0.91, z: right.z + reach.z } },
      facing: { type: "inward", side: "right" },
    });
    assert.ok(result.success && result.value.type === "world");
    const direction: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      result.value.transform.rotation, { x: 0, y: 0, z: 1 },
    );
    const extension: number = AutoMovieEngineVector3.dot(direction, reach) / Math.hypot(reach.x, reach.z);
    const clearance: number = AutoMovieEngineVector3.dot(direction, across) / Math.hypot(across.x, across.z);
    assert.ok(extension > 0 && Math.abs(extension - clearance) < 1e-12, `${extension} vs ${clearance}`);
  });

  test("a palm directly ahead of its shoulder turns halfway toward the other hand", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
    for (const side of ["right", "left"] as const) {
      const sign: number = side === "right" ? 1 : -1;
      const at: IAutoMovieVector3 = {
        x: context.entry.posture.root.x - sign * body.measure.shoulderHalfWidth,
        y: 0.9,
        z: context.entry.posture.root.z + 0.4,
      };
      const result: ReturnType<typeof resolveHumanReferenceTarget> = resolveHumanReferenceTarget(context, {
        target: { kind: "point", frame: "world", at },
        facing: { type: "inward", side },
      });
      assert.ok(result.success && result.value.type === "world");
      assert.deepEqual(result.value.transform.position, at);
      const direction: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        result.value.transform.rotation, { x: 0, y: 0, z: 1 },
      );
      assert.ok(AutoMovieEngineVector3.distance(direction, {
        x: sign * Math.SQRT1_2, y: 0, z: Math.SQRT1_2,
      }) < 1e-12);
    }
  });

  /**
   * A person target's frame is the point its tangent lays beside the region on
   * the partner's curved surface, and the region's own point without one.
   * Each expected point is the engine's surface offset placed on the
   * partner's displayed bone, read apart from the frame pipeline.
   */
  test("reads a person target's laid point, not its region's point", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const partner: IAutoMovieMotionHumanPosture = prepareStandPosture(body)(
      { x: 0, y: 0, z: 0.6 },
      180,
    );
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(
      body,
      {},
      {
        subject: "a",
        partners: [
          {
            subject: "b",
            body,
            plan: syntheticHumanPlan({ duration: 2, posture: partner }),
          },
        ],
      },
    );
    const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
      AutoMovieMotionHumanPosture.prepareDisplay(body)(partner),
    );
    function world(frame: IAutoMovieHumanoidSurfaces.IFrame): IAutoMovieVector3 {
      return AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePointNormal(
        frame,
      )(bones[AutoMovieEngineBoneIndex[frame.bone]]!).point;
    }
    function read(target: IAutoMovieMotionTargetPerson): IAutoMovieVector3 {
      return requireMotionValue(prepareHumanFrameReader(
        context,
        requireMotionValue(resolveHumanReferenceTarget(context, { target })),
      )().at(0.5)).position;
    }
    const tangent: IAutoMovieHumanoidSurfaces.ITangent = { up: 0.03, out: 0.04 };
    const laid: IAutoMovieVector3 = world(
      AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfaceOffset(
        body.skeleton,
        body.profile,
        "abdomen",
      )(tangent),
    );
    const own: IAutoMovieVector3 = world(body.surfaces.regions.abdomen);
    const offset: IAutoMovieVector3 = read({
      kind: "person",
      subject: "b",
      region: "abdomen",
      tangent,
    });
    const plain: IAutoMovieVector3 = read({
      kind: "person",
      subject: "b",
      region: "abdomen",
    });
    assert.ok(AutoMovieEngineVector3.distance(offset, laid) <= 1e-9);
    assert.ok(AutoMovieEngineVector3.distance(plain, own) <= 1e-9);
    // A 50 mm offset moves the point at least 40 mm along the surface.
    assert.ok(AutoMovieEngineVector3.distance(offset, plain) > 0.04);
  });
});

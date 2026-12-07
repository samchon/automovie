import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../test/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../../../test/src/support/numeric/nclose";
import { assert, describe, it } from "../../../../../../test/src/support/unit";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import { point as seatedPoint } from "../../seated-placement/seated/point";
import { prepareRoot as seatedPrepareRoot } from "../../seated-placement/seated/prepareRoot";
import { HUMAN_MOUNT_RIDER_ARM } from "./HUMAN_MOUNT_RIDER_ARM";
import { HUMAN_MOUNT_RIDER_LEAN } from "./HUMAN_MOUNT_RIDER_LEAN";
import { addHumanSpineFlexion } from "./addHumanSpineFlexion";
import { prepareHumanMountReachReach } from "./prepareHumanMountReachReach";

describe("prepareHumanMountReachReach", () => {
  it("returns zero lean when both grips are already inside arm reach and flexes to the exact reach boundary when forward", async () => {
    const body: IAutoMovieMotionHumanBody =
      await humanFixtureBody("f-average");
    const saddleFront: IAutoMovieVector3 = {
      x: 0,
      y: 0.867909,
      z: -0.04627,
    };
    const bearing: IAutoMovieVector3 = seatedPoint(body, {
      at: saddleFront,
      yaw: 0,
      depth: 0.27,
    });
    const rooted: ReturnType<typeof seatedPrepareRoot> =
      seatedPrepareRoot(body);
    const root: IAutoMovieVector3 = rooted(bearing, {
      yaw: 0,
      pitch: 0,
      roll: 0,
    });
    const seated: IAutoMovieMotionHumanPosture = {
      root,
      yaw: 0,
      pitch: 0,
      roll: 0,
      joints: {},
      limbs: {},
    };
    const resolve: ReturnType<typeof prepareResolveHumanPosture> =
      prepareResolveHumanPosture(body);
    const readBones: ReturnType<typeof preparePoseBones> = preparePoseBones(
      body,
      ["leftUpperArm", "leftLowerArm", "leftHand", "rightUpperArm"],
    );
    const upright: IAutoMovieResolvedBones = readBones(resolve(seated).pose);
    const leftShoulder: IAutoMovieVector3 =
      upright[AutoMovieEngineBoneIndex.leftUpperArm]!.worldPosition;
    const rightShoulder: IAutoMovieVector3 =
      upright[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition;
    const armLen: number =
      AutoMovieEngineVector3.distance(
        leftShoulder,
        upright[AutoMovieEngineBoneIndex.leftLowerArm]!.worldPosition,
      ) +
      AutoMovieEngineVector3.distance(
        upright[AutoMovieEngineBoneIndex.leftLowerArm]!.worldPosition,
        upright[AutoMovieEngineBoneIndex.leftHand]!.worldPosition,
      );
    const reach: (
      points: Partial<Record<"left" | "right", IAutoMovieVector3>>,
    ) => number = prepareHumanMountReachReach(body)(seated, ["left", "right"]);

    // Grips well within arm reach require zero spine flexion.
    const closeLean: number = reach({
      left: {
        x: leftShoulder.x,
        y: leftShoulder.y - 0.1,
        z: leftShoulder.z + 0.25,
      },
      right: {
        x: rightShoulder.x,
        y: rightShoulder.y - 0.1,
        z: rightShoulder.z + 0.25,
      },
    });
    assert.equal(closeLean, 0);

    // Mid-distance grips flex the spine to bring the shoulder right onto HUMAN_MOUNT_RIDER_ARM * armLen.
    const midLeft: IAutoMovieVector3 = {
      x: 0.18,
      y: leftShoulder.y - 0.25,
      z: leftShoulder.z + 0.56,
    };
    const midRight: IAutoMovieVector3 = {
      x: -0.18,
      y: rightShoulder.y - 0.25,
      z: rightShoulder.z + 0.56,
    };
    const midLean: number = reach({ left: midLeft, right: midRight });
    assert.ok(midLean > 0 && midLean < HUMAN_MOUNT_RIDER_LEAN);
    const midPose: IAutoMoviePose = resolve(
      addHumanSpineFlexion(seated, midLean),
    ).pose;
    const midBones: IAutoMovieResolvedBones = readBones(midPose);
    const midDist: number = AutoMovieEngineVector3.distance(
      midBones[AutoMovieEngineBoneIndex.leftUpperArm]!.worldPosition,
      midLeft,
    );
    assert.ok(nclose(midDist, HUMAN_MOUNT_RIDER_ARM * armLen, 1e-4));

    // Far bicycle grips cap spine flexion at HUMAN_MOUNT_RIDER_LEAN.
    const farLean: number = reach({
      left: { x: 0.18, y: 0.867909, z: 0.47373 },
      right: { x: -0.18, y: 0.867909, z: 0.47373 },
    });
    assert.equal(farLean, HUMAN_MOUNT_RIDER_LEAN);
  });
});

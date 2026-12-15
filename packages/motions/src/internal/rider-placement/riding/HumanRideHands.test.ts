import { nclose, vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, it } from "vitest";
import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanRide,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import { point as seatedPoint } from "../../seated-placement/seated/point";
import { prepareRoot as seatedPrepareRoot } from "../../seated-placement/seated/prepareRoot";
import { prepareSocket as seatedPrepareSocket } from "../../seated-placement/seated/prepareSocket";
import { HUMAN_MOUNT_RIDER_ARM } from "../mount-transfers/HUMAN_MOUNT_RIDER_ARM";
import { HUMAN_MOUNT_RIDER_LEAN } from "../mount-transfers/HUMAN_MOUNT_RIDER_LEAN";
import { HumanRideHands } from "./HumanRideHands";
import type { IHumanRideHandsHands } from "./IHumanRideHandsHands";

const IDENTITY: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: AutoMovieCoreQuaternion.identity(),
};

describe("HumanRideHands", () => {
  it("adds pelvic tilt about the seated bearing when forward bicycle grips exceed spine-only reach", async () => {
    const body: IAutoMovieMotionHumanBody =
      await humanFixtureBody("f-small");
    const saddleFront: IAutoMovieVector3 = {
      x: 0,
      y: 0.867909,
      z: -0.04627,
    };
    const leftGrip: IAutoMovieVector3 = { x: 0.18, y: 0.867909, z: 0.47373 };
    const rightGrip: IAutoMovieVector3 = { x: -0.18, y: 0.867909, z: 0.47373 };
    const bearing: IAutoMovieVector3 = seatedPoint(body, {
      at: saddleFront,
      yaw: 0,
      depth: 0.27,
    });
    const seatedRoot: IAutoMovieVector3 = seatedPrepareRoot(body)(bearing, {
      yaw: 0,
      pitch: 0,
      roll: 0,
    });
    const riding: IAutoMovieMotionHumanPosture = {
      root: seatedRoot,
      yaw: 0,
      pitch: 0,
      roll: 0,
      joints: {},
      limbs: {},
    };
    const prop: IAutoMovieMotionHumanProp = {
      subject: "bicycle",
      frame: IDENTITY,
      points: {
        saddle: { point: saddleFront, normal: { x: 0, y: 1, z: 0 } },
        leftGrip: { point: leftGrip, normal: { x: 0, y: 1, z: 0 } },
        rightGrip: { point: rightGrip, normal: { x: 0, y: 1, z: 0 } },
      },
      shapes: [
        {
          id: "handlebar",
          material: "solid",
          kind: "capsule",
          radius: 0.0115,
          halfLength: 0.24,
          transform: {
            position: { x: 0, y: 0.867909, z: 0.47373 },
            rotation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
          },
        },
      ],
      affordances: [
        {
          id: "leftGrip",
          kind: "handle",
          symmetry: "round",
          extent: null,
          aperture: 0.023,
          length: 0.12,
          frame: {
            translation: leftGrip,
            rotation: AutoMovieCoreQuaternion.identity(),
            scale: { x: 1, y: 1, z: 1 },
          },
        },
        {
          id: "rightGrip",
          kind: "handle",
          symmetry: "round",
          extent: null,
          aperture: 0.023,
          length: 0.12,
          frame: {
            translation: rightGrip,
            rotation: AutoMovieCoreQuaternion.identity(),
            scale: { x: 1, y: 1, z: 1 },
          },
        },
      ],
    };
    const params: IAutoMovieMotionHumanRide.IParams = {
      on: "bicycle",
      duration: 4,
      seat: "saddle",
      hands: { left: "leftGrip", right: "rightGrip" },
    };
    const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRide.IParams> =
      motionActionContext(body, params, {
        props: [prop],
        posture: riding,
      });
    const support: IAutoMovieMotionHumanPropReader = context.prop("bicycle");
    const prepared: ReturnType<typeof HumanRideHands> = HumanRideHands(
      context,
      "bicycle",
      support,
      riding,
      IDENTITY,
      0.6,
    );
    assert(prepared.success);
    const hands: IHumanRideHandsHands = prepared.value;
    const grips: ReturnType<IHumanRideHandsHands["gripsAt"]> = hands.gripsAt(
      0,
      IDENTITY,
    );

    // At taken = 0, the posture matches entry untouched.
    const atStart: IAutoMovieMotionHumanPosture = hands.posture(
      grips,
      IDENTITY,
      0,
    );
    assert.equal(atStart, riding);

    // At taken = 1, spine reaches HUMAN_MOUNT_RIDER_LEAN, pelvis tilts forward
    // about the planted seat socket, and both shoulders come within reach.
    const atHold: IAutoMovieMotionHumanPosture = hands.posture(
      grips,
      IDENTITY,
      1,
    );
    assert.equal(atHold.joints.spine?.[0], HUMAN_MOUNT_RIDER_LEAN);
    assert.ok(atHold.pitch > 0 && atHold.pitch <= 45);
    const socketAt: (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 =
      seatedPrepareSocket(body);
    assert.ok(vclose(socketAt(atHold), bearing, 1e-9));

    const resolve: ReturnType<typeof prepareResolveHumanPosture> =
      prepareResolveHumanPosture(body);
    const readBones: ReturnType<typeof preparePoseBones> = preparePoseBones(
      body,
      ["leftUpperArm", "leftLowerArm", "leftHand", "rightUpperArm"],
    );
    const upright: IAutoMovieResolvedBones = readBones(resolve(riding).pose);
    const armLen: number =
      AutoMovieCoreVector3.distance(
        upright[AutoMovieCoreBoneIndex.leftUpperArm]!.worldPosition,
        upright[AutoMovieCoreBoneIndex.leftLowerArm]!.worldPosition,
      ) +
      AutoMovieCoreVector3.distance(
        upright[AutoMovieCoreBoneIndex.leftLowerArm]!.worldPosition,
        upright[AutoMovieCoreBoneIndex.leftHand]!.worldPosition,
      );
    const held: IAutoMovieResolvedBones = readBones(resolve(atHold).pose);
    // Both bars have axis +X and normal +Y, so fingers point along +Z.
    // Undo the palm centre offset to measure the end of the second link.
    function wrist(at: IAutoMovieVector3): IAutoMovieVector3 {
      return {
        x: at.x,
        y: at.y + 0.0115 + 0.075 * body.measure.hand,
        z: at.z - 0.35 * body.measure.hand,
      };
    }
    const leftDist: number = AutoMovieCoreVector3.distance(
      held[AutoMovieCoreBoneIndex.leftUpperArm]!.worldPosition,
      wrist(leftGrip),
    );
    const rightDist: number = AutoMovieCoreVector3.distance(
      held[AutoMovieCoreBoneIndex.rightUpperArm]!.worldPosition,
      wrist(rightGrip),
    );
    assert.ok(nclose(leftDist, HUMAN_MOUNT_RIDER_ARM * armLen, 1e-4));
    assert.ok(nclose(rightDist, HUMAN_MOUNT_RIDER_ARM * armLen, 1e-4));
  });

  it.each(["stationary", "sliding"] as const)("separates wrist reach from shaft clearance on a %s seat", async (seat) => {
    const body: IAutoMovieMotionHumanBody =
      await humanFixtureBody("f-small");
    const saddleFront: IAutoMovieVector3 = { x: 0, y: 0.7, z: 0 };
    const bearing: IAutoMovieVector3 = seatedPoint(body, {
      at: saddleFront,
      yaw: 0,
      depth: 0.27,
    });
    const seatedRoot: IAutoMovieVector3 = seatedPrepareRoot(body)(bearing, {
      yaw: 0,
      pitch: 0,
      roll: 0,
    });
    const riding: IAutoMovieMotionHumanPosture = {
      root: seatedRoot,
      yaw: 0,
      pitch: 0,
      roll: 0,
      joints: {},
      limbs: {},
    };
    const leftGrip: IAutoMovieVector3 = { x: 0.18, y: 1.0, z: 0.2 };
    const rightGrip: IAutoMovieVector3 = { x: -0.18, y: 1.0, z: 0.2 };
    const sliding: boolean = seat === "sliding";
    const subject: string = sliding ? "rower" : "scooter";
    const frame = {
      translation: saddleFront,
      rotation: IDENTITY.rotation,
      scale: { x: 1, y: 1, z: 1 },
    };
    const prop: IAutoMovieMotionHumanProp = {
      subject,
      ...(sliding ? {
        affordances: [
          { id: "rail", kind: "slider" as const, extent: null, frame, travel: 0.4 },
          { id: "seat", kind: "seat" as const, extent: null, frame, rides: "rail" },
        ],
        point: (id: string) => () => id === "seat"
          ? { point: saddleFront, rotation: IDENTITY.rotation, normal: { x: 0, y: 1, z: 0 } }
          : undefined,
      } : {}),
      frame: IDENTITY,
      points: {
        seat: { point: saddleFront, normal: { x: 0, y: 1, z: 0 } },
        leftGrip: { point: leftGrip, normal: { x: 0, y: 1, z: 0 } },
        rightGrip: { point: rightGrip, normal: { x: 0, y: 1, z: 0 } },
      },
      shapes: [
        {
          id: "bar",
          material: "solid",
          kind: "capsule",
          radius: 0.015,
          halfLength: 0.24,
          transform: {
            position: { x: 0, y: 1.0, z: 0.2 },
            rotation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
          },
        },
      ],
    };
    const params: IAutoMovieMotionHumanRide.IParams = {
      on: subject,
      ...(sliding ? { feet: {}, placeFeet: true } : {}),
      duration: 4,
      seat: "seat",
      hands: { left: "leftGrip", right: "rightGrip" },
    };
    const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRide.IParams> =
      motionActionContext(body, params, {
        props: [prop],
        posture: riding,
        base: sliding ? {
          kind: "seated",
          seat: { at: saddleFront, yaw: 0, depth: 0.27, workingSeat: true },
        } : { kind: "standing" },
      });
    const support: IAutoMovieMotionHumanPropReader = context.prop(subject);
    const prepared: ReturnType<typeof HumanRideHands> = HumanRideHands(
      context,
      subject,
      support,
      riding,
      IDENTITY,
      0.6,
    );
    assert(prepared.success);
    const hands: IHumanRideHandsHands = prepared.value;
    const grips: ReturnType<IHumanRideHandsHands["gripsAt"]> = hands.gripsAt(
      0,
      IDENTITY,
    );
    const atHold: IAutoMovieMotionHumanPosture = hands.posture(
      grips,
      IDENTITY,
      1,
    );
    if (sliding) {
      // The shaft is 0.20 m in front of the seat, inside the clearance
      // interval. Rotating both palms leaves that distance unchanged.
      assert.ok(atHold.pitch < 0);
      const rotated = hands.posture({
        left: { ...grips.left!, normal: { x: 0, y: 0, z: 1 } },
        right: { ...grips.right!, normal: { x: 0, y: 0, z: 1 } },
      }, IDENTITY, 1);
      assert.ok(nclose(rotated.pitch, atHold.pitch, 1e-10));
      const away = hands.posture(grips, IDENTITY, 1, { x: 0, y: 0, z: -0.08 });
      assert.equal(away.pitch, 0);
      return;
    }
    assert.equal(atHold.pitch, 0);
    assert.ok(vclose(atHold.root, seatedRoot, 1e-12));
  });
});

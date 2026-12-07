import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { readHumanSeatedReachJointRooms } from "./readHumanSeatedReachJointRooms";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

describe("readHumanSeatedReachJointRooms", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const entry = motionActionContext(body, {}).entry;

  test("returns no leanable joints for a standing role", () => {
    const display = motionActionContext.prepareDisplay(body)(entry.posture);
    const standing = {
      body,
      posture: { root: entry.posture.root, yaw: entry.posture.yaw },
      bones: display.bones,
      seated: false,
    };
    assert.deepEqual(readHumanSeatedReachJointRooms(standing), []);
    assert.deepEqual(readHumanSeatedReachJointRooms({ ...standing, seated: undefined }), []);
  });

  test("computes positive remaining flexion rooms for an upright seated trunk with horizontal thighs", () => {
    // Upright trunk along +Y and horizontal thigh along +Z => hip flexion = 90 deg, spine flexion = 0 deg.
    const bones: ({ worldPosition: IAutoMovieVector3; worldRotation: IAutoMovieQuaternion } | undefined)[] = [];
    const set = (bone: keyof typeof AutoMovieEngineBoneIndex, p: IAutoMovieVector3): void => {
      bones[AutoMovieEngineBoneIndex[bone]] = { worldPosition: p, worldRotation: IDENTITY };
    };
    set("hips", { x: 0, y: 0.5, z: 0 });
    set("spine", { x: 0, y: 0.65, z: 0 });
    set("chest", { x: 0, y: 0.85, z: 0 });
    set("upperChest", { x: 0, y: 1.0, z: 0 });
    set("neck", { x: 0, y: 1.15, z: 0 });
    set("leftUpperLeg", { x: 0.1, y: 0.5, z: 0 });
    set("leftLowerLeg", { x: 0.1, y: 0.5, z: 0.45 });

    const rooms = readHumanSeatedReachJointRooms({
      body,
      posture: { root: { x: 0, y: 0.5, z: 0 }, yaw: 0 },
      bones,
      seated: true,
    });
    assert.ok(rooms.length >= 2);
    assert.equal(rooms[0]!.bone, "hips");
    // Every returned joint must have strictly positive room.
    for (const joint of rooms) assert.ok(joint.room > 0, joint.bone);
    // An already forward-bent spine leaves strictly less room than an upright one.
    set("chest", { x: 0, y: 0.8, z: 0.1 });
    set("upperChest", { x: 0, y: 0.9, z: 0.25 });
    set("neck", { x: 0, y: 0.95, z: 0.45 });
    const bentRooms = readHumanSeatedReachJointRooms({
      body,
      posture: { root: { x: 0, y: 0.5, z: 0 }, yaw: 0 },
      bones,
      seated: true,
    });
    const uprightTotal: number = rooms.reduce((s, j) => s + j.room, 0);
    const bentTotal: number = bentRooms.reduce((s, j) => s + j.room, 0);
    assert.ok(bentTotal < uprightTotal);
  });
});

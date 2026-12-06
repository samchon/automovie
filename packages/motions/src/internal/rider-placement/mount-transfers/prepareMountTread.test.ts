import {
  AutoMovieEngineBoneIndex,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMoviePhysicalShapeBox,
  IAutoMoviePose,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { humanFixtureBody } from "../../../../../../test/src/features/internal/fixtures/humanFixtureBody";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareHumanColliderPlacement } from "../../collider-placement/prepareHumanColliderPlacement";
import type { IPrepareMountTreadCandidate } from "./IPrepareMountTreadCandidate";
import type { IPrepareMountTreadPlate } from "./IPrepareMountTreadPlate";
import { prepareMountTread } from "./prepareMountTread";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };

/** A stirrup tread 0.12 m across and 0.08 m deep, its top at the frame's origin. */
function plate(width: number): IPrepareMountTreadPlate {
  const shape: IAutoMoviePhysicalShapeBox = {
    kind: "box",
    id: "tread",
    material: "steel",
    transform: { position: { x: 0, y: -0.005, z: 0 }, rotation: IDENTITY },
    halfExtents: { x: width / 2, y: 0.005, z: 0.04 },
  };
  const pose: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY };
  return {
    pose,
    shape,
    bounds: AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape)(pose),
  };
}

/** The foot's and toes' colliders' span across the tread, placed at the candidate's ankle. */
function span(
  body: IAutoMovieMotionHumanBody,
  pose: IAutoMoviePose,
  side: AutoMovieHumanSide,
  candidate: IPrepareMountTreadCandidate,
): number {
  const foot = side === "left" ? "leftFoot" : "rightFoot";
  const toes = side === "left" ? "leftToes" : "rightToes";
  const bones = preparePoseBones(body, [foot, toes])(pose);
  const bone = bones[AutoMovieEngineBoneIndex[foot]]!;
  const relative = AutoMovieEngineRigidTransform.prepareRelative({
    position: bone.worldPosition,
    rotation: bone.worldRotation,
  });
  const place = AutoMovieEngineRigidTransform.prepareCompose(candidate.ankle);
  let min: number = Infinity;
  let max: number = -Infinity;
  for (const part of prepareHumanColliderPlacement(body)(bones))
    for (const shape of part.shapes) {
      const bounds = AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape)(
        place(relative(part.pose)),
      );
      min = Math.min(min, bounds.min.x);
      max = Math.max(max, bounds.max.x);
    }
  return max - min;
}

/** The yaw of a rotation about +Y, radians. */
function yaw(rotation: IAutoMovieRigidTransform["rotation"]): number {
  const forward = AutoMovieEngineQuaternion.rotateVector(rotation, { x: 0, y: 0, z: 1 });
  return Math.atan2(forward.x, forward.z);
}

describe("prepareMountTread", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const rest: IAutoMoviePose = { skeleton: body.skeleton.id, root: null, joints: [] };

  test("lays the foot's own axis along the tread's depth, so the foot's breadth spans the tread", () => {
    for (const side of ["left", "right"] as const) {
      const candidates = prepareMountTread({
        body,
        side,
        pose: rest,
        plate: plate(0.12),
        iron: [],
        rotation: IDENTITY,
        depth: 0,
      });
      assert.ok(candidates.length > 0, side);
      for (const candidate of candidates) {
        // The rest foot is toed out 0.171 rad; laid on the tread, its bone
        // turns that much back in, so the foot points along the depth.
        assert.ok(
          Math.abs(yaw(candidate.ankle.rotation) - (side === "left" ? -0.171 : 0.171)) <= 1e-3,
          `${side} yaw ${yaw(candidate.ankle.rotation)}`,
        );
        // Across the tread the foot spans its own breadth, 0.101 m, which a
        // 0.12 m tread holds; the toed-out bone axes span 0.131 m.
        const across: number = span(body, rest, side, candidate);
        assert.ok(Math.abs(across - 0.1011) <= 5e-4 && across < 0.12, `${side} span ${across}`);
      }
    }
  });

  test("keeps the requested turn of the foot's own axes on the tread", () => {
    const quarter = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(30);
    const [straight] = prepareMountTread({
      body,
      side: "left",
      pose: rest,
      plate: plate(0.3),
      iron: [],
      rotation: IDENTITY,
      depth: 0,
    });
    const [turned] = prepareMountTread({
      body,
      side: "left",
      pose: rest,
      plate: plate(0.3),
      iron: [],
      rotation: quarter,
      depth: 0,
    });
    assert.ok(straight !== undefined && turned !== undefined);
    assert.ok(
      Math.abs(yaw(turned.ankle.rotation) - yaw(straight.ankle.rotation) - Math.PI / 6) <= 1e-9,
    );
  });
});

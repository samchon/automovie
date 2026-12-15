import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  AutoMovieCoreBoneIndex,
  AutoMovieCorePhysics,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMoviePhysicalShapeBox,
  IAutoMoviePose,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { humanFixture } from "../../test/human/fixtures/humanFixture";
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
    bounds: AutoMovieCorePhysics.preparePhysicalShapeBounds(shape)(pose),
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
  const bone = bones[AutoMovieCoreBoneIndex[foot]]!;
  const relative = AutoMovieCoreRigidTransform.prepareRelative({
    position: bone.worldPosition,
    rotation: bone.worldRotation,
  });
  const place = AutoMovieCoreRigidTransform.prepareCompose(candidate.ankle);
  let min: number = Infinity;
  let max: number = -Infinity;
  for (const part of prepareHumanColliderPlacement(body)(bones))
    for (const shape of part.shapes) {
      const bounds = AutoMovieCorePhysics.preparePhysicalShapeBounds(shape)(
        place(relative(part.pose)),
      );
      min = Math.min(min, bounds.min.x);
      max = Math.max(max, bounds.max.x);
    }
  return max - min;
}

/** The yaw of a rotation about +Y, radians. */
function yaw(rotation: IAutoMovieRigidTransform["rotation"]): number {
  const forward = AutoMovieCoreQuaternion.rotateVector(rotation, { x: 0, y: 0, z: 1 });
  return Math.atan2(forward.x, forward.z);
}

describe("prepareMountTread", async () => {
  test("uses only the bounds of iron beyond the foot's entire sweep", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const support: IPrepareMountTreadPlate = plate(0.12);
    const pose: IAutoMoviePose = { skeleton: body.skeleton.id, root: null, joints: [] };
    const input = {
      body, side: "left" as const, pose, plate: support, rotation: IDENTITY, depth: 0,
    };
    const clear = prepareMountTread({ ...input, iron: [] });
    assert.ok(clear.length > 0);
    let reads: number = 0;
    const distant = prepareMountTread({
      ...input,
      iron: [{
        shape: support.shape,
        get pose(): IAutoMovieRigidTransform {
          ++reads;
          return { position: { x: 0, y: 2, z: 0 }, rotation: IDENTITY };
        },
      }],
    });
    assert.deepEqual(distant, clear);
    assert.equal(reads, 1);
  });

  for (const name of humanFixture.NAMES) {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody(name);
    const rest: IAutoMoviePose = { skeleton: body.skeleton.id, root: null, joints: [] };

    test(`${name}: lays the foot's heel-to-ball line along the tread's depth`, () => {
      for (const side of ["left", "right"] as const) {
        const heel = body.surfaces.sockets[side === "left" ? "heelLeft" : "heelRight"].point;
        const ball = body.surfaces.sockets[side === "left" ? "ballLeft" : "ballRight"].point;
        const candidates = prepareMountTread({
          body,
          side,
          pose: rest,
          plate: plate(0.3),
          iron: [],
          rotation: IDENTITY,
          depth: 0,
        });
        assert.ok(candidates.length > 0, side);
        for (const candidate of candidates) {
          // The foot's long axis, heel to metatarsal heads, in the bone's
          // frame, carried by the ankle onto the tread's axes.
          const along = AutoMovieCoreQuaternion.rotateVector(candidate.ankle.rotation, {
            x: ball.x - heel.x,
            y: 0,
            z: ball.z - heel.z,
          });
          assert.ok(Math.abs(along.x) <= 1e-12 && along.z > 0, `${side} ${along.x}`);
        }
      }
    });

    test(`${name}: seats the foot across a 0.12 m stirrup tread`, () => {
      // The horse's stirrup tread widths run 0.11-0.13 m (HORSE_BANDS
      // stirrupWidth); the default 0.12 m tread must admit the foot bearing on
      // it, and turning the foot onto the tread must keep its lateral span
      // aligned to its own rest-frame hull breadth (not diagonal across the tread).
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
          const width = span(body, rest, side, candidate);
          const unturned = span(body, rest, side, {
            ...candidate,
            ankle: { position: candidate.ankle.position, rotation: IDENTITY },
          });
          assert.ok(
            width <= unturned + 0.002 && width < 0.135,
            `${side} width=${width} unturned=${unturned}`,
          );
        }
      }
    });
  }

  test("keeps the requested turn of the foot's own axes on the tread", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const rest: IAutoMoviePose = { skeleton: body.skeleton.id, root: null, joints: [] };
    const turnBy = AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(30);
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
      rotation: turnBy,
      depth: 0,
    });
    assert.ok(straight !== undefined && turned !== undefined);
    assert.ok(
      Math.abs(yaw(turned.ankle.rotation) - yaw(straight.ankle.rotation) - Math.PI / 6) <= 1e-9,
    );
  });
});

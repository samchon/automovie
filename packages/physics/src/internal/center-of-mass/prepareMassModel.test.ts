import { AutoMovieGeometrySkeletonBonesOperations } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieResolveCenterOfMass,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { prepareMassModel } from "./prepareMassModel";

const BONE_INDEX = AutoMovieGeometrySkeletonBonesOperations.BONE_INDEX;
const BONE_NAMES = AutoMovieGeometrySkeletonBonesOperations.BONE_NAMES;

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };
const YAW_90 = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };

function fullRigRest(): IAutoMovieResolvedBone[] {
  return BONE_NAMES.map(
    (bone): IAutoMovieResolvedBone => ({
      bone,
      localRotation: IDENTITY,
      worldPosition: { x: 0, y: 0, z: 0 },
      worldRotation: IDENTITY,
    }),
  );
}

describe("prepareMassModel", (): void => {
  test("deduplicates rig bones, detaches model inputs, and poses weighted centres and principal axes", (): void => {
    const pointA = { x: 1, y: 0, z: 0 };
    const source: IAutoMovieResolveCenterOfMass.IModel = {
      mass: 4,
      segments: [
        { bone: "hips", mass: 1, point: pointA, inertia: { x: 2, y: 3, z: 4 }, axes: IDENTITY },
        { bone: "hips", mass: 3, point: { x: 0, y: 2, z: 0 }, inertia: { x: 1, y: 1, z: 1 }, axes: IDENTITY },
      ],
    };
    const prepared = prepareMassModel(source);
    pointA.x = 99;

    assert.equal(prepared.type, "prepared-mass-model");
    assert.deepEqual(prepared.bones, ["hips"]);
    assert.equal(prepared.model.segments[0]!.point.x, 1);

    const resolved = fullRigRest();
    resolved[BONE_INDEX.hips] = {
      bone: "hips",
      localRotation: YAW_90,
      worldPosition: { x: 2, y: 1, z: 0 },
      worldRotation: YAW_90,
    };

    // Yaw +90 about +Y sends (1, 0, 0) -> (0, 0, -1), so segment points land at
    // (2, 1, -1) with mass 1 and (2, 3, 0) with mass 3; weighted mean is (2, 2.5, -0.25).
    const centre = prepared.place(resolved);
    assert.ok(Math.abs(centre.x - 2) <= 1e-12);
    assert.ok(Math.abs(centre.y - 2.5) <= 1e-12);
    assert.ok(Math.abs(centre.z + 0.25) <= 1e-12);

    const posed = prepared.pose(resolved);
    assert.ok(Math.abs(posed.centre.x - 2) <= 1e-12);
    assert.ok(Math.abs(posed.centre.y - 2.5) <= 1e-12);
    assert.ok(Math.abs(posed.centre.z + 0.25) <= 1e-12);
    assert.equal(posed.parts.length, 2);
    assert.ok(
      Math.abs(posed.parts[0]!.inertiaRotation.y - Math.SQRT1_2) <= 1e-12 &&
        Math.abs(posed.parts[0]!.inertiaRotation.w - Math.SQRT1_2) <= 1e-12,
    );
  });

  test("refuses negative mass or inertia, zero axes quaternion, and mismatched total mass", (): void => {
    const validSeg: IAutoMovieResolveCenterOfMass.ISegment = {
      bone: "hips",
      mass: 2,
      point: { x: 0, y: 0, z: 0 },
      inertia: { x: 1, y: 1, z: 1 },
      axes: IDENTITY,
    };
    assert.throws(
      () => prepareMassModel({ mass: 2, segments: [{ ...validSeg, inertia: { x: -1, y: 1, z: 1 } }] }),
      /nonnegative mass and inertia/,
    );
    assert.throws(
      (): unknown => prepareMassModel({ mass: 3, segments: [validSeg] }),
      /positive segment mass sum/,
    );
    assert.throws(
      (): unknown => prepareMassModel({ mass: -2, segments: [{ ...validSeg, mass: -2 }] }),
      /nonnegative mass and inertia/,
    );
    assert.throws(
      (): unknown =>
        prepareMassModel({
          mass: 2,
          segments: [{ ...validSeg, axes: { x: 0, y: 0, z: 0, w: 0 } }],
        }),
      /nonzero frame for hips/,
    );
  });
});

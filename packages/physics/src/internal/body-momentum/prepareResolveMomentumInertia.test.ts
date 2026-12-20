import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometrySkeletonBonesOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieQuaternion, IAutoMovieResolveCenterOfMass, IAutoMovieResolvedBone, IAutoMovieResolvedBones, IAutoMovieVector3 } from "@automovie/interface";
import { prepareApplyMomentumTensor } from "./prepareApplyMomentumTensor";
import { prepareResolveMomentumInertia } from "./prepareResolveMomentumInertia";

const prepareAxisAngle = AutoMovieGeometryQuaternion.prepareAxisAngle;
const rotateVector = AutoMovieGeometryQuaternion.rotateVector;
const multiply = AutoMovieGeometryQuaternion.multiply;
const inverse = AutoMovieGeometryQuaternion.inverse;
const BONE_INDEX = AutoMovieGeometrySkeletonBonesOperations.BONE_INDEX;
const normalize = AutoMovieGeometryVector3.normalize;
const add = AutoMovieGeometryVector3.add;
const subtract = AutoMovieGeometryVector3.subtract;
const length = AutoMovieGeometryVector3.length;

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const REST: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const LEAN: IAutoMovieQuaternion = prepareAxisAngle(
  normalize({ x: 0.4, y: 0.2, z: 1 }),
)(35);

/** The reflection of a rotation through the sagittal plane x = 0. */
function mirror(q: IAutoMovieQuaternion): IAutoMovieQuaternion {
  return { x: q.x, y: -q.y, z: -q.z, w: q.w };
}

/**
 * A four-segment body, mirror-symmetric across x = 0: an anisotropic trunk,
 * a chest above it and two tilted thighs with off-centre masses.
 */
const SEGMENTS: readonly (IAutoMovieResolveCenterOfMass.ISegment & {
  readonly at: IAutoMovieVector3;
  readonly turn: IAutoMovieQuaternion;
})[] = [
  { bone: "hips", mass: 11, point: { x: 0, y: 0.05, z: 0.01 }, inertia: { x: 0.09, y: 0.07, z: 0.05 }, axes: REST, at: { x: 0, y: 1, z: 0 }, turn: REST },
  { bone: "spine", mass: 24, point: { x: 0, y: 0.2, z: -0.02 }, inertia: { x: 0.4, y: 0.3, z: 0.2 }, axes: REST, at: { x: 0, y: 1.2, z: 0 }, turn: { x: 0.1, y: 0, z: 0, w: Math.sqrt(0.99) } },
  { bone: "leftUpperLeg", mass: 8, point: { x: 0.01, y: -0.18, z: 0.02 }, inertia: { x: 0.12, y: 0.03, z: 0.11 }, axes: LEAN, at: { x: 0.1, y: 0.95, z: 0 }, turn: LEAN },
  { bone: "rightUpperLeg", mass: 8, point: { x: -0.01, y: -0.18, z: 0.02 }, inertia: { x: 0.12, y: 0.03, z: 0.11 }, axes: mirror(LEAN), at: { x: -0.1, y: 0.95, z: 0 }, turn: mirror(LEAN) },
];
const MODEL: IAutoMovieResolveCenterOfMass.IModel = {
  mass: SEGMENTS.reduce((sum, { mass }) => sum + mass, 0),
  segments: SEGMENTS.map(({ bone, mass, point, inertia, axes }) => ({ bone, mass, point, inertia, axes })),
};

function posed(): IAutoMovieResolvedBones {
  const bones: (IAutoMovieResolvedBone | undefined)[] = [];
  for (const { bone, at, turn } of SEGMENTS)
    bones[BONE_INDEX[bone]] = {
      bone,
      localRotation: turn,
      worldPosition: at,
      worldRotation: turn,
    };
  return bones;
}

/** Every bone turned by `q` about `about`, then moved by `shift`. */
function moved(
  bones: IAutoMovieResolvedBones,
  about: IAutoMovieVector3,
  q: IAutoMovieQuaternion,
  shift: IAutoMovieVector3,
): IAutoMovieResolvedBones {
  return bones.map((bone) =>
    bone === undefined
      ? undefined
      : {
          ...bone,
          worldPosition: add(
            add(about, rotateVector(q, subtract(bone.worldPosition, about))),
            shift,
          ),
          worldRotation: multiply(q, bone.worldRotation),
        },
  );
}

function largest(tensor: readonly (readonly number[])[]): number {
  return Math.max(...tensor.flat().map(Math.abs));
}

describe("whole-body inertia and momentum", () => {
  const inertia = prepareResolveMomentumInertia(MODEL);
  const bones: IAutoMovieResolvedBones = posed();

  test("keeps the tensor under translation and transforms it as R I Rᵀ under rotation", () => {
    const tensor: number[][] = inertia(bones);
    const scale: number = largest(tensor);
    const shifted: number[][] = inertia(moved(bones, ZERO, REST, { x: 3, y: 0, z: -2 }));
    assert.ok(largest(tensor.map((row, i) => row.map((v, j) => v - shifted[i]![j]!))) <= 1e-12 * scale);

    const r: IAutoMovieQuaternion = prepareAxisAngle(normalize({ x: 1, y: -2, z: 0.7 }))(73);
    const turned: number[][] = inertia(moved(bones, ZERO, r, ZERO));
    const apply = prepareApplyMomentumTensor(tensor);
    const units: IAutoMovieVector3[] = [
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 },
      { x: 0, y: 0, z: 1 },
    ];
    for (const [i, unit] of units.entries()) {
      // Column i of R I Rᵀ is R I (Rᵀ e_i).
      const want = rotateVector(r, apply(rotateVector(inverse(r), unit)));
      const got: IAutoMovieVector3 = { x: turned[0]![i]!, y: turned[1]![i]!, z: turned[2]![i]! };
      assert.ok(length(subtract(want, got)) <= 1e-9 * scale);
    }
  });

  test("has no products of inertia across the plane a symmetric body mirrors in", () => {
    const tensor: number[][] = inertia(bones);
    const scale: number = largest(tensor);

    assert.ok(Math.abs(tensor[0]![1]!) <= 1e-12 * scale);
    assert.ok(Math.abs(tensor[0]![2]!) <= 1e-12 * scale);
    assert.ok(Math.abs(tensor[1]![2]!) > 1e-6 * scale);
  });

  test("sums two boxes' principal moments and their parallel-axis terms", () => {
    // Boxes of 3 kg, 0.2 × 0.1 × 0.4 m, 0.3 m either side of the origin along
    // x, the second turned a quarter about z: m (b² + c²) / 12 per axis.
    const mass = 3;
    const [w, h, d] = [0.2, 0.1, 0.4];
    const box: IAutoMovieVector3 = {
      x: (mass * (h * h + d * d)) / 12,
      y: (mass * (w * w + d * d)) / 12,
      z: (mass * (w * w + h * h)) / 12,
    };
    const quarter: IAutoMovieQuaternion = prepareAxisAngle({ x: 0, y: 0, z: 1 })(90);
    const model: IAutoMovieResolveCenterOfMass.IModel = {
      mass: 2 * mass,
      segments: [
        { bone: "hips", mass, point: { x: -0.3, y: 0, z: 0 }, inertia: box, axes: REST },
        { bone: "spine", mass, point: { x: 0.3, y: 0, z: 0 }, inertia: box, axes: quarter },
      ],
    };
    const frame: IAutoMovieResolvedBone = { bone: "hips", localRotation: REST, worldPosition: ZERO, worldRotation: REST };
    const pair: (IAutoMovieResolvedBone | undefined)[] = [];
    pair[BONE_INDEX.hips] = frame;
    pair[BONE_INDEX.spine] = { ...frame, bone: "spine" };
    const closed: number[][] = [
      [box.x + box.y, 0, 0],
      [0, box.y + box.x + 2 * mass * 0.09, 0],
      [0, 0, 2 * box.z + 2 * mass * 0.09],
    ];
    const tensor: number[][] = prepareResolveMomentumInertia(model)(pair);

    for (let i = 0; i < 3; ++i)
      for (let j = 0; j < 3; ++j)
        assert.ok(Math.abs(tensor[i]![j]! - closed[i]![j]!) <= 1e-12, `entry ${i}${j}`);
  });
});

import {
  AutoMovieGeometryArticulationOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometrySkeletonBonesOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { prepareResolveMomentum } from "./prepareResolveMomentum";
import type { IAutoMovieQuaternion, IAutoMovieResolveCenterOfMass, IAutoMovieResolvedBone, IAutoMovieResolvedBones, IAutoMovieVector3 } from "@automovie/interface";
import { prepareApplyMomentumTensor } from "./prepareApplyMomentumTensor";
import { prepareResolveMomentumInertia } from "./prepareResolveMomentumInertia";

const prepareResolveCenterOfMassPlace = AutoMovieGeometryArticulationOperations.prepareResolveCenterOfMassPlace;
const prepareAxisAngle = AutoMovieGeometryQuaternion.prepareAxisAngle;
const rotateVector = AutoMovieGeometryQuaternion.rotateVector;
const multiply = AutoMovieGeometryQuaternion.multiply;
const BONE_INDEX = AutoMovieGeometrySkeletonBonesOperations.BONE_INDEX;
const normalize = AutoMovieGeometryVector3.normalize;
const add = AutoMovieGeometryVector3.add;
const subtract = AutoMovieGeometryVector3.subtract;
const length = AutoMovieGeometryVector3.length;
const scale = AutoMovieGeometryVector3.scale;

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };
const MODEL = {
  mass: 2,
  segments: [{ bone: "hips" as const, mass: 2, point: { x: 0, y: 0, z: 0 }, inertia: { x: 1, y: 1, z: 1 }, axes: IDENTITY }],
};
const at = (y: number) => {
  const bones = [];
  bones[0] = { bone: "hips" as const, localRotation: IDENTITY, worldPosition: { x: 0, y, z: 0 }, worldRotation: IDENTITY };
  return bones;
};

describe("prepareResolveMomentum", (): void => {
  const momentum = prepareResolveMomentum(MODEL);

  test("reads a rigid translation as linear momentum m v alone", (): void => {
    // 0.5 m in 0.25 s is 2 m/s; 2 kg gives 4 kg m/s.
    const read = momentum(at(1), at(1.5), 0.25);
    assert.ok(Math.abs(read.velocity.y - 2) <= 1e-12);
    assert.ok(Math.abs(read.linear.y - 4) <= 1e-12);
    assert.ok(Math.abs(read.angular.x) + Math.abs(read.angular.y) + Math.abs(read.angular.z) <= 1e-12);
  });

  test("refuses a non-positive interval", (): void => {
    assert.throws((): unknown => momentum(at(0), at(0), 0), /positive interval, got 0/);
  });
});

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
const BODY: IAutoMovieResolveCenterOfMass.IModel = {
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

describe("whole-body inertia and momentum", () => {
  const inertia = prepareResolveMomentumInertia(BODY);
  const momentum = prepareResolveMomentum(BODY);
  const bones: IAutoMovieResolvedBones = posed();

  test("reads a rigid turn about the centre as I ω with no linear momentum", () => {
    const centre: IAutoMovieVector3 = prepareResolveCenterOfMassPlace(BODY)(bones);
    const axis: IAutoMovieVector3 = normalize({ x: 0.3, y: 1, z: -0.5 });
    const dt = 1e-3;
    const turn = prepareAxisAngle(axis);
    // 1 rad/s over 1 ms, half a turn either side of the posed middle.
    const half = (sign: number) => moved(bones, centre, turn((sign * dt * 90) / Math.PI), ZERO);
    const { linear, angular } = momentum(half(-1), half(1), dt);
    const expected: IAutoMovieVector3 = prepareApplyMomentumTensor(inertia(bones))(axis);

    // The central difference of a 1 mrad turn is accurate to about 2e-7.
    assert.ok(length(subtract(angular, expected)) <= 1e-6 * length(expected));
    assert.ok(length(linear) <= 1e-9);
  });

  test("reads a uniform glide as m v with no angular momentum", () => {
    const v: IAutoMovieVector3 = { x: 0.4, y: -0.3, z: 1.2 };
    const { linear, angular } = momentum(bones, moved(bones, ZERO, REST, scale(v, 0.01)), 0.01);
    const p: IAutoMovieVector3 = scale(v, BODY.mass);

    assert.ok(length(subtract(linear, p)) <= 1e-9 * length(p));
    assert.ok(length(angular) <= 1e-9);
  });
});

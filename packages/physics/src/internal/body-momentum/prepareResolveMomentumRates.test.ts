import type { AutoMovieGeometryKinematicsTypes } from "@automovie/geometry";
import { AutoMovieGeometrySkeletonBonesOperations } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieBodyMomentum, IAutoMovieQuaternion, IAutoMovieResolveCenterOfMass, IAutoMovieResolvedBone, IAutoMovieResolvedBones, IAutoMovieVector3 } from "@automovie/interface";

import { prepareResolveMomentumPose } from "./prepareResolveMomentumPose";
import { prepareResolveMomentumRates } from "./prepareResolveMomentumRates";

const BONE_INDEX = AutoMovieGeometrySkeletonBonesOperations.BONE_INDEX;

const { hips, spine } = BONE_INDEX;
const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const REST: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const QUARTER: IAutoMovieQuaternion = {
  x: 0,
  y: 0,
  z: Math.SQRT1_2,
  w: Math.SQRT1_2,
};
const PART: IAutoMovieResolveCenterOfMass.ISegment = {
  bone: "hips",
  mass: 2,
  point: { x: 1, y: 0, z: 0 },
  inertia: { x: 2, y: 3, z: 4 },
  axes: REST,
};
type Rate = AutoMovieGeometryKinematicsTypes.IAutoMovieGeometryKinematicsBoneRate;

function frames(
  origin: IAutoMovieVector3,
  rotation = REST,
  second?: IAutoMovieVector3,
): IAutoMovieResolvedBones {
  const bones: (IAutoMovieResolvedBone | undefined)[] = [];
  bones[hips] = {
    bone: "hips",
    worldPosition: origin,
    worldRotation: rotation,
    localRotation: rotation,
  };
  if (second !== undefined)
    bones[spine] = {
      bone: "spine",
      worldPosition: second,
      worldRotation: REST,
      localRotation: REST,
    };
  return bones;
}

function sample(model: IAutoMovieResolveCenterOfMass.IModel) {
  const place =
    prepareResolveMomentumPose(model);
  const read =
    prepareResolveMomentumRates(model);
  return { place, read };
}

function vector(
  actual: IAutoMovieVector3,
  x: number,
  y: number,
  z: number,
): void {
  assert.ok(Math.hypot(actual.x - x, actual.y - y, actual.z - z) <= 1e-12);
}

describe("prepareResolveAutoMovieMomentumRates", () => {
  test("adds the velocity at an off-centre mass and scales momentum with mass and rate", () => {
    const bones = frames({ x: 4, y: -1, z: 2 });
    for (const [massScale, speed] of [
      [1, 1],
      [1, 0.5],
      [4, 1],
    ] as const) {
      const sensor = sample({
        mass: 2 * massScale,
        segments: [
          {
            ...PART,
            mass: 2 * massScale,
            inertia: { x: 2 * massScale, y: 3 * massScale, z: 4 * massScale },
          },
        ],
      });
      const rates: (Rate | undefined)[] = [];
      rates[hips] = {
        linear: { x: 7 * speed, y: 0, z: 0 },
        angular: { x: 0, y: 0, z: 5 * speed },
      };
      const posed = sensor.place(bones);
      const result = sensor.read(posed, bones, rates);
      vector(result.centre, 5, -1, 2);
      vector(result.velocity, 7 * speed, 5 * speed, 0);
      vector(result.linear, 14 * massScale * speed, 10 * massScale * speed, 0);
      vector(result.angular, 0, 0, 20 * massScale * speed);
      result.centre.x = 100;
      result.angular.z = 99;
      vector(posed.centre, 5, -1, 2);
      vector(rates[hips].angular, 0, 0, 5 * speed);
      vector(
        sensor.read(posed, bones, rates).angular,
        0,
        0,
        20 * massScale * speed,
      );
    }
  });

  test("keeps orbital angular momentum under common translation", () => {
    const model: IAutoMovieResolveCenterOfMass.IModel = {
      mass: 6,
      segments: [
        { ...PART, mass: 3, point: ZERO, inertia: ZERO },
        { ...PART, bone: "spine", mass: 3, point: ZERO, inertia: ZERO },
      ],
    };
    const sensor = sample(model);
    for (const shift of [0, 2]) {
      const bones = frames({ x: shift - 2, y: 0, z: 0 }, REST, {
        x: shift + 2,
        y: 0,
        z: 0,
      });
      const rates: (Rate | undefined)[] = [];
      rates[hips] = { linear: { x: shift, y: -4, z: 0 }, angular: ZERO };
      rates[spine] = { linear: { x: shift, y: 4, z: 0 }, angular: ZERO };
      const result: IAutoMovieBodyMomentum = sensor.read(
        sensor.place(bones),
        bones,
        rates,
      );
      vector(result.centre, shift, 0, 0);
      vector(result.velocity, shift, 0, 0);
      vector(result.linear, 6 * shift, 0, 0);
      vector(result.angular, 0, 0, 48);
    }
  });

  test("rotates anisotropic spin in the principal frame and retains zero-mass inertia", () => {
    const rates: (Rate | undefined)[] = [];
    rates[hips] = { linear: ZERO, angular: { x: 1, y: 0, z: 0 } };
    const local = sample({ mass: 2, segments: [{ ...PART, axes: QUARTER }] });
    const plain = frames(ZERO);
    vector(local.read(local.place(plain), plain, rates).angular, 3, 0, 0);

    const model = {
      mass: 2,
      segments: [
        PART,
        {
          ...PART,
          bone: "spine",
          mass: 0,
          point: ZERO,
          inertia: { x: 0, y: 0, z: 2 },
        } as const,
      ],
    };
    const placed = frames(ZERO, QUARTER, ZERO);
    const sensor = sample(model);
    const posed = sensor.place(placed);
    assert.throws(
      () => sensor.read(posed, placed, rates),
      /posed bone and rate spine/,
    );
    rates[spine] = { linear: ZERO, angular: { x: 0, y: 0, z: 3 } };
    const result = sensor.read(posed, placed, rates);
    vector(result.centre, 0, 1, 0);
    vector(result.velocity, 0, 0, 1);
    vector(result.linear, 0, 0, 2);
    vector(result.angular, 3, 0, 6);
  });

  test("refuses rates, frames, and posed masses incomplete for the declared model", () => {
    const model = { mass: 2, segments: [PART] };
    const { place, read } = sample(model);
    const bones = frames(ZERO);
    const posed = place(bones);
    const rates: (Rate | undefined)[] = [];
    rates[hips] = { linear: ZERO, angular: ZERO };
    assert.throws(() => read(posed, [], rates), /posed bone and rate hips/);
    assert.throws(() => read(posed, bones, []), /posed bone and rate hips/);
    assert.throws(
      () => read({ ...posed, parts: [] }, bones, rates),
      /ordered posed parts/,
    );
    assert.throws(
      () =>
        read(
          { ...posed, parts: [{ ...posed.parts[0]!, mass: 1 }] },
          bones,
          rates,
        ),
      /part mass for hips/,
    );
    assert.throws(
      () => sample({ ...model, mass: 0 }).read(posed, bones, rates),
      /positive total mass/,
    );
    assert.throws(
      () => sample({ ...model, mass: 3 }).read(posed, bones, rates),
      /exact ordered mass sum/,
    );
    const invalid = sample({ ...model, segments: [{ ...PART, mass: -2 }] });
    assert.throws(
      () =>
        invalid.read(
          { ...posed, parts: [{ ...posed.parts[0]!, mass: -2 }] },
          bones,
          rates,
        ),
      /part mass for hips/,
    );
  });
});

import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieContactReceipt,
  IAutoMoviePhysicalShapeBounds,
  IAutoMoviePhysicalShapePairContact,
  IAutoMoviePhysicalShapeSphere,
  IAutoMoviePreparePhysicalGeometry,
} from "@automovie/interface";

import { readPhysicalGeometryContactReceipt } from "./readPhysicalGeometryContactReceipt";

const SPHERE: IAutoMoviePhysicalShapeSphere = {
  kind: "sphere",
  id: "ball",
  radius: 0.5,
  material: "rubber",
  transform: {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  },
};
const A: Omit<IAutoMoviePreparePhysicalGeometry.ICollider, "pose"> = {
  body: "crane",
  link: "hook",
  shape: SPHERE,
};
const B: Omit<IAutoMoviePreparePhysicalGeometry.ICollider, "pose"> = {
  body: "crate",
  link: "lid",
  shape: { ...SPHERE, id: "knob", material: "wood" },
};

function box(x: number): IAutoMoviePhysicalShapeBounds.IResult {
  return { min: { x, y: 0, z: 0 }, max: { x: x + 1, y: 1, z: 1 } };
}

function witness(distance: number): IAutoMoviePhysicalShapePairContact {
  return {
    distance,
    normal: { x: 1, y: 0, z: 0 },
    pointA: { x: 1, y: 0.5, z: 0.25 },
    pointB: { x: 1 + distance, y: 0.5, z: 0.75 },
  };
}

describe("readPhysicalGeometryContactReceipt", () => {
  test.each([8, 16])("reads only the single touching witness among %i pairs", (count) => {
    let reads: number = 0;
    for (let i: number = 0; i < count; ++i) {
      const receipt = readPhysicalGeometryContactReceipt(A, B, 0, 0.25, box(0), box(1.25 + i), () => {
        ++reads;
        return witness(0.25);
      });
      assert.equal(receipt !== null, i === 0);
    }
    assert.equal(reads, 1);
  });

  test("skips the witness for boxes apart beyond the prediction on any axis", () => {
    let reads: number = 0;
    const read = (): IAutoMoviePhysicalShapePairContact => {
      ++reads;
      return witness(0);
    };
    // The boxes are 0.25 apart on x.
    assert.equal(
      readPhysicalGeometryContactReceipt(A, B, 0, 0.2, box(0), box(1.25), read),
      null,
    );
    assert.equal(
      readPhysicalGeometryContactReceipt(A, B, 0, 0.2, box(1.25), box(0), read),
      null,
    );
    assert.equal(reads, 0);
  });

  test("reads the witness for boxes within the prediction and refuses a farther pair", () => {
    let reads: number = 0;
    const read = (): IAutoMoviePhysicalShapePairContact => {
      ++reads;
      return witness(0.375);
    };
    assert.equal(
      readPhysicalGeometryContactReceipt(A, B, 0, 0.25, box(0), box(1.25), read),
      null,
    );
    assert.equal(reads, 1);
  });

  test("keeps finite large and subnormal coordinates in the same midpoint", () => {
    const point = { x: Number.MAX_VALUE, y: -Number.MAX_VALUE, z: Number.MIN_VALUE };
    const bounds = { min: point, max: point };
    const receipt = readPhysicalGeometryContactReceipt(A, B, 0, 0, bounds, bounds, () => ({
      ...witness(0), pointA: point, pointB: point,
    }));
    assert.deepEqual(receipt?.point, point);
    assert.notEqual(receipt?.point, point);
  });

  test.each([8, 16])("uses the original midpoint without rereading rounded supports for %i queries", (count) => {
    const x = 2 ** 49;
    const left = { x: x + 2.5, y: 0, z: 0 };
    const right = { x: x + 2, y: 0, z: 0 };
    const bounds = { min: right, max: left };
    for (const original of [true, false]) {
      let reads = 0;
      for (let i = 0; i < count; ++i) {
        const hit = readPhysicalGeometryContactReceipt(A, B, i, 0, bounds, bounds, () => ({
          ...witness(-0.5),
          ...(original && { midpoint: { x: x + 2.25, y: 0, z: 0 } }),
          get pointA() { ++reads; return left; },
          get pointB() { ++reads; return right; },
        }));
        assert.equal(hit?.point.x, x + 2.25);
        assert.equal(hit?.separation, -0.5);
      }
      assert.equal(reads, original ? 0 : 2 * count);
    }
  });

  test("returns the exact receipt with the mid point and the clamped compression", () => {
    const touching: IAutoMovieContactReceipt | null =
      readPhysicalGeometryContactReceipt(A, B, 2.5, 0, box(0), box(1), () =>
        witness(-0.25),
      );
    assert.deepEqual(touching, {
      id: "geometry:crane/hook/ball:crate/lid/knob:2.5",
      source: "geometric",
      start: 2.5,
      end: 2.5,
      a: { body: "crane", link: "hook", shape: "ball", material: "rubber" },
      b: { body: "crate", link: "lid", shape: "knob", material: "wood" },
      point: { x: 0.875, y: 0.5, z: 0.5 },
      normal: { x: 1, y: 0, z: 0 },
      impulse: null,
      separation: -0.25,
      compression: 0.25,
    });
    const apart: IAutoMovieContactReceipt | null =
      readPhysicalGeometryContactReceipt(A, B, 0, 0.5, box(0), box(1.25), () =>
        witness(0.25),
      );
    assert.equal(apart?.separation, 0.25);
    assert.equal(apart?.compression, 0);
  });
});

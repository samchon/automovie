import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieProjectile,
  IAutoMovieProjectileState,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { prepareAirProjectile } from "./prepareAirProjectile";

function near(actual: number, expected: number, tolerance: number = 1e-12): void {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${actual} is not within ${tolerance} of ${expected}`,
  );
}

function nearQuaternion(actual: IAutoMovieQuaternion | undefined, expected: IAutoMovieQuaternion): void {
  assert.ok(actual !== undefined);
  near(actual.x, expected.x);
  near(actual.y, expected.y);
  near(actual.z, expected.z);
  near(actual.w, expected.w);
}

const THROW: IAutoMovieProjectile = {
  origin: { x: 1, y: 2, z: 3 },
  velocity: { x: 4, y: 10, z: -2 },
  gravity: { x: 0, y: -10, z: 0 },
};
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

describe("prepareAirProjectile", () => {
  test("rejects out-of-range drag and unsteppable replay horizons", () => {
    const drag = { coefficient: 0.5, area: 1, mass: 1 };
    assert.throws(() => prepareAirProjectile({ ...THROW, drag: { ...drag, mass: 0 } }), RangeError);
    assert.throws(() => prepareAirProjectile({ ...THROW, drag: { ...drag, coefficient: -0.1 } }), RangeError);
    assert.throws(() => prepareAirProjectile({ ...THROW, drag: { ...drag, area: -1 } }), RangeError);
    const read = prepareAirProjectile({ ...THROW, drag });
    assert.throws(() => read(Number.MAX_VALUE), RangeError);
  });

  test("reads a drag-free flight as x0 + v·t + ½·g·t²", () => {
    const state: IAutoMovieProjectileState = prepareAirProjectile(THROW)(2);
    near(state.position.x, 1 + 4 * 2);
    near(state.position.y, 2 + 10 * 2 - 5 * 4);
    near(state.position.z, 3 - 2 * 2);
    near(state.velocity.y, 10 - 10 * 2);
    assert.equal(state.rotation, undefined);
  });

  test("turns model forward +Z onto the velocity", () => {
    const level: IAutoMovieProjectile = {
      origin: { x: 0, y: 0, z: 0 },
      velocity: { x: 3, y: 0, z: 0 },
      gravity: { x: 0, y: 0, z: 0 },
      attitude: { kind: "velocity" },
    };
    // +Z onto +X is a quarter turn about +Y.
    nearQuaternion(prepareAirProjectile(level)(1).rotation, {
      x: 0,
      y: Math.SQRT1_2,
      z: 0,
      w: Math.SQRT1_2,
    });
  });

  test("rests at identity at a vertical throw's apex", () => {
    const vertical: IAutoMovieProjectile = {
      origin: { x: 0, y: 0, z: 0 },
      velocity: { x: 0, y: 10, z: 0 },
      gravity: { x: 0, y: -10, z: 0 },
      attitude: { kind: "velocity" },
    };
    nearQuaternion(prepareAirProjectile(vertical)(1).rotation, IDENTITY);
  });

  test("spins about the axis at the stated rate in degrees per second", () => {
    const spun: IAutoMovieProjectile = {
      ...THROW,
      attitude: { kind: "spin", axis: { x: 0, y: 2, z: 0 }, rate: 90 },
    };
    const read = prepareAirProjectile(spun);
    nearQuaternion(read(0).rotation, IDENTITY);
    nearQuaternion(read(1).rotation, { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 });
    nearQuaternion(read(2).rotation, { x: 0, y: 1, z: 0, w: 0 });
  });

  test("composes a spin after the launch attitude", () => {
    // A half turn about +X, then a quarter turn about +Y in the body frame.
    const spun: IAutoMovieProjectile = {
      ...THROW,
      attitude: {
        kind: "spin",
        axis: { x: 0, y: 1, z: 0 },
        rate: 90,
        rotation: { x: 1, y: 0, z: 0, w: 0 },
      },
    };
    // (1,0,0,0)·(0,s,0,s) = (s, 0, s, 0) by the Hamilton product.
    nearQuaternion(prepareAirProjectile(spun)(1).rotation, {
      x: Math.SQRT1_2,
      y: 0,
      z: Math.SQRT1_2,
      w: 0,
    });
  });

  test("holds a fixed attitude, identity when unstated", () => {
    const stated: IAutoMovieQuaternion = { x: 0, y: 0, z: 1, w: 0 };
    nearQuaternion(
      prepareAirProjectile({ ...THROW, attitude: { kind: "fixed", rotation: stated } })(3).rotation,
      stated,
    );
    nearQuaternion(prepareAirProjectile({ ...THROW, attitude: { kind: "fixed" } })(3).rotation, IDENTITY);
  });

  test("slows a dragged flight below the drag-free one", () => {
    const dragged: IAutoMovieProjectile = {
      ...THROW,
      drag: { coefficient: 0.47, area: 0.01, mass: 0.1 },
    };
    const free: IAutoMovieProjectileState = prepareAirProjectile(THROW)(1);
    const slowed: IAutoMovieProjectileState = prepareAirProjectile(dragged)(1);
    assert.ok(slowed.position.x < free.position.x);
    assert.ok(Math.hypot(slowed.velocity.x, slowed.velocity.z) < Math.hypot(free.velocity.x, free.velocity.z));
  });
});

import { nclose } from "@automovie/config";
import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMovieRigMass,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsLinkInertia } from "../index";

const UPRIGHT = { x: 0, y: 0, z: 0, w: 1 };

function bar(
  pieces: number,
  sL: number = 1,
  sM: number = 1,
): IAutoMovieRigMass {
  const mass: number = (3 * sM) / pieces;
  const length: number = (2 * sL) / pieces;
  const h: number = 0.1 * sL;
  const d: number = 0.2 * sL;
  return AutoMoviePhysicsLinkInertia.combine({
    parts: Array.from(
      { length: pieces },
      (_, index): IAutoMovieCombinePhysicalMassProperties.IPart => ({
        mass,
        centerOfMass: {
          x: 5 * sL + (index + 0.5) * length,
          y: 1 * sL,
          z: 0,
        },
        inertia: {
          x: (mass * (h * h + d * d)) / 12,
          y: (mass * (length * length + d * d)) / 12,
          z: (mass * (length * length + h * h)) / 12,
        },
        inertiaRotation: UPRIGHT,
      }),
    ),
  });
}

describe("Composite link mass and inertia aggregation", (): void => {
  test("restores combined mass and inertia after editing and undoing parts and skips empty work", () => {
    for (const count of [8, 16]) {
      let reads: number = 0;
      const raw = Array.from({ length: count }, (_, i) => ({
        mass: 0,
        centerOfMass: { x: i, y: 0, z: 0 },
        inertia: { x: 1, y: 2, z: 2 },
        inertiaRotation: UPRIGHT,
      }));
      const proxy = new Proxy(raw, {
        get(target, key, receiver) {
          if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
          return Reflect.get(target, key, receiver);
        },
      });
      const empty = AutoMoviePhysicsLinkInertia.combine({ parts: proxy });
      assert.equal(empty.mass, 0);
      assert.equal(reads, count);
    }
    const parts = [
      { mass: 1, centerOfMass: { x: -1, y: 0, z: 0 }, inertia: { x: 0.2, y: 0.3, z: 0.4 }, inertiaRotation: UPRIGHT },
      { mass: 2, centerOfMass: { x: 1, y: 0, z: 0 }, inertia: { x: 0.4, y: 0.5, z: 0.6 }, inertiaRotation: UPRIGHT },
    ];
    const initial = AutoMoviePhysicsLinkInertia.combine({ parts });
    for (const mass of [4, 0, 2]) {
      parts[1] = { ...parts[1]!, mass };
      const measured = AutoMoviePhysicsLinkInertia.combine({ parts });
      const fresh = AutoMoviePhysicsLinkInertia.combine({ parts: structuredClone(parts) });
      assert.deepEqual(measured, fresh);
      if (mass === 2) assert.deepEqual(measured, initial);
    }
  });

  test("zero total mass leaves no principal moment even with a stated tensor", () => {
    const zero = { x: 0, y: 0, z: 0 };
    const result = AutoMoviePhysicsLinkInertia.combine({
      parts: [{ mass: 0, centerOfMass: { x: 4, y: 1, z: 3 },
        inertia: { x: 1, y: 2, z: 2 }, inertiaRotation: UPRIGHT }],
    });
    assert.deepEqual(result, { mass: 0, centre: zero, moments: zero, products: zero });
  });

  test("does not depend on how a rigid bar is partitioned", (): void => {
    for (const pieces of [1, 2, 7]) {
      const { mass, centre, moments, products } = bar(pieces);
      const actual: readonly number[] = [
        mass,
        centre.x,
        centre.y,
        centre.z,
        moments.x,
        moments.y,
        moments.z,
        products.x,
        products.y,
        products.z,
      ];
      const expected: readonly number[] = [
        3,
        6,
        1,
        0,
        (3 * 0.05) / 12,
        (3 * 4.04) / 12,
        (3 * 4.01) / 12,
        0,
        0,
        0,
      ];
      expected.forEach((value: number, index: number): void =>
        assert.ok(nclose(actual[index]!, value, 0.00003)),
      );
    }
  });

  test("rotates part principal axes into the link frame", (): void => {
    const half: number = Math.PI / 8;
    const { moments, products } = AutoMoviePhysicsLinkInertia.combine({
      parts: [
        {
          mass: 1,
          centerOfMass: { x: 0, y: 0, z: 0 },
          inertia: { x: 1, y: 2, z: 3 },
          inertiaRotation: { x: 0, y: 0, z: AutoMovieGeometryMath.sin(half), w: AutoMovieGeometryMath.cos(half) },
        },
      ],
    });
    assert.ok(
      nclose(moments.x, 1.5, 0.001) &&
        nclose(moments.y, 1.5, 0.001) &&
        nclose(moments.z, 3, 0.001),
    );
    assert.ok(
      nclose(products.z, -0.5, 0.001) &&
        nclose(products.x, 0, 0.001) &&
        nclose(products.y, 0, 0.001),
    );
  });

  test("returns zero mass and inertia for an empty part list", (): void => {
    const { mass, centre, moments, products } =
      AutoMoviePhysicsLinkInertia.combine({ parts: [] });
    assert.deepEqual(
      [mass, centre, moments, products],
      [0, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }],
    );
  });

  test("rescales mass, centre, moments, and products by mass and length units", (): void => {
    const sL: number = 3;
    const sM: number = 2.5;
    const base = bar(4, 1, 1);
    const scaled = bar(4, sL, sM);
    assert.ok(nclose(scaled.mass / base.mass, sM, 1e-12));
    assert.ok(nclose(scaled.centre.x / base.centre.x, sL, 1e-12));
    assert.ok(nclose(scaled.centre.y / base.centre.y, sL, 1e-12));
    assert.ok(nclose(scaled.moments.x / base.moments.x, sM * sL * sL, 1e-9));
    assert.ok(nclose(scaled.moments.y / base.moments.y, sM * sL * sL, 1e-9));
    assert.ok(nclose(scaled.moments.z / base.moments.z, sM * sL * sL, 1e-9));
  });

  test("aggregates and rescales nonzero off-diagonal products under 3-axis offsets and rotations", (): void => {
    const half: number = Math.PI / 8;
    const rotZ45 = { x: 0, y: 0, z: AutoMovieGeometryMath.sin(half), w: AutoMovieGeometryMath.cos(half) };
    function pair(sL: number, sM: number): IAutoMovieRigMass {
      return AutoMoviePhysicsLinkInertia.combine({
        parts: [
          {
            mass: 2 * sM,
            centerOfMass: { x: 1 * sL, y: 2 * sL, z: 3 * sL },
            inertia: { x: 0.4 * sM * sL * sL, y: 1.0 * sM * sL * sL, z: 0.8 * sM * sL * sL },
            inertiaRotation: rotZ45,
          },
          {
            mass: 2 * sM,
            centerOfMass: { x: -1 * sL, y: -2 * sL, z: -3 * sL },
            inertia: { x: 0.4 * sM * sL * sL, y: 1.0 * sM * sL * sL, z: 0.8 * sM * sL * sL },
            inertiaRotation: rotZ45,
          },
        ],
      });
    }
    const base = pair(1, 1);
    // Centre is origin; each part has r = ±(1, 2, 3), m = 2:
    // Rotated part tensor: I_xx = I_yy = 0.7, I_zz = 0.8, I_xy = -0.3 (per part -> -0.6 total).
    // Parallel-axis contribution of both parts (total m_sum = 4):
    // moments += 4*(4+9, 1+9, 1+4) = (52, 40, 20);
    // products: I_yz = -4*(2*3) = -24, I_zx = -4*(3*1) = -12, I_xy = -0.6 - 4*(1*2) = -8.6.
    assert.ok(nclose(base.moments.x, 53.4, 1e-9));
    assert.ok(nclose(base.moments.y, 41.4, 1e-9));
    assert.ok(nclose(base.moments.z, 21.6, 1e-9));
    assert.ok(nclose(base.products.x, -24, 1e-9));
    assert.ok(nclose(base.products.y, -12, 1e-9));
    assert.ok(nclose(base.products.z, -8.6, 1e-9));

    const sL: number = 2.5;
    const sM: number = 1.8;
    const scaled = pair(sL, sM);
    const factor: number = sM * sL * sL;
    assert.ok(nclose(scaled.moments.x / base.moments.x, factor, 1e-9));
    assert.ok(nclose(scaled.moments.y / base.moments.y, factor, 1e-9));
    assert.ok(nclose(scaled.moments.z / base.moments.z, factor, 1e-9));
    assert.ok(nclose(scaled.products.x / base.products.x, factor, 1e-9));
    assert.ok(nclose(scaled.products.y / base.products.y, factor, 1e-9));
    assert.ok(nclose(scaled.products.z / base.products.z, factor, 1e-9));
  });

  test("rotates part principal axes about X and Y and handles non-empty zero-mass parts", (): void => {
    const half: number = Math.PI / 8;
    const s: number = AutoMovieGeometryMath.sin(half);
    const c: number = AutoMovieGeometryMath.cos(half);
    const rotX = AutoMoviePhysicsLinkInertia.combine({
      parts: [
        {
          mass: 1,
          centerOfMass: { x: 0, y: 0, z: 0 },
          inertia: { x: 1, y: 2, z: 4 },
          inertiaRotation: { x: s, y: 0, z: 0, w: c },
        },
      ],
    });
    assert.ok(nclose(rotX.moments.x, 1, 1e-9));
    assert.ok(nclose(rotX.moments.y, 3, 1e-9));
    assert.ok(nclose(rotX.moments.z, 3, 1e-9));
    assert.ok(nclose(rotX.products.x, -1, 1e-9));

    const rotY = AutoMoviePhysicsLinkInertia.combine({
      parts: [
        {
          mass: 1,
          centerOfMass: { x: 0, y: 0, z: 0 },
          inertia: { x: 2, y: 1, z: 4 },
          inertiaRotation: { x: 0, y: s, z: 0, w: c },
        },
      ],
    });
    assert.ok(nclose(rotY.moments.x, 3, 1e-9));
    assert.ok(nclose(rotY.moments.y, 1, 1e-9));
    assert.ok(nclose(rotY.moments.z, 3, 1e-9));
    assert.ok(nclose(rotY.products.y, 1, 1e-9));

    const zeroMass = AutoMoviePhysicsLinkInertia.combine({
      parts: [
        {
          mass: 0,
          centerOfMass: { x: 2, y: 3, z: 4 },
          inertia: { x: 0, y: 0, z: 0 },
          inertiaRotation: UPRIGHT,
        },
      ],
    });
    assert.deepEqual(zeroMass, {
      mass: 0,
      centre: { x: 0, y: 0, z: 0 },
      moments: { x: 0, y: 0, z: 0 },
      products: { x: 0, y: 0, z: 0 },
    });
  });
});

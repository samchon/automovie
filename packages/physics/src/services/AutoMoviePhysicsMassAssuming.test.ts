import type { IAutoMovieRigSolid } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsMassAssuming } from "./AutoMoviePhysicsMassAssuming";

describe("The mass of a link that nobody stated", (): void => {
  function ball(x: number, radius: number): IAutoMovieRigSolid {
    return { kind: "sphere", id: `ball${x}`, material: "matter", radius, transform: { position: { x, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } };
  }
  function near(found: number, wanted: number): void {
    assert.ok(Math.abs(found - wanted) <= 1e-9 * Math.max(1, Math.abs(wanted)), `${found} instead of ${wanted}`);
  }

  test("recomputes inertia after a solid edit and restores the original mass distribution", () => {
    const solids = [ball(-1, 1), ball(1, 1)];
    const request = { solids };
    const first = AutoMoviePhysicsMassAssuming.assume(request);
    for (const radius of [2, 1]) {
      solids[1] = ball(1, radius);
      const measured = AutoMoviePhysicsMassAssuming.assume(request);
      const fresh = AutoMoviePhysicsMassAssuming.assume({ solids: [ball(-1, 1), ball(1, radius)] });
      assert.deepEqual(measured, fresh);
      near(measured.mass, (1 + radius ** 3) * 4000 * Math.PI / 3);
      // The assumed ball encloses both spheres about the mean of their centres.
      near(measured.centre.x, 0);
      near(measured.moments.x, 0.4 * measured.mass * (1 + radius) ** 2);
      if (radius === 1) assert.deepEqual(measured, first);
      else assert.notDeepEqual(measured.moments, first.moments);
    }
  });

  test("reads each solid once for both volume and reach", () => {
    for (const n of [8, 16]) {
      let reads: number = 0;
      const solids = new Proxy(Array.from({ length: n }, (_, i) => ball(i, 1)), {
        get(target, key, receiver) {
          if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
          return Reflect.get(target, key, receiver);
        },
      });
      const { mass, centre, moments } = AutoMoviePhysicsMassAssuming.assume({ solids });
      near(centre.x, (n - 1) / 2);
      near(mass, n * 4000 * Math.PI / 3);
      near(moments.x, 0.4 * mass * ((n + 1) / 2) ** 2);
      assert.equal(reads, n);
    }
  });

  test("a ball weighs what it holds in water, about its own middle", (): void => {
    const { mass, centre, moments, products } = AutoMoviePhysicsMassAssuming.assume({ solids: [ball(0.3, 0.1)] });
    near(mass, (4000 * Math.PI * 0.1 ** 3) / 3);
    near(centre.x, 0.3);
    for (const moment of [moments.x, moments.y, moments.z]) near(moment, 0.4 * mass * 0.1 * 0.1);
    assert.deepEqual(products, { x: 0, y: 0, z: 0 });
  });

  test("two balls count as one that reaches around both", (): void => {
    const { mass, centre, moments } = AutoMoviePhysicsMassAssuming.assume({ solids: [ball(-0.2, 0.1), ball(0.2, 0.1)] });
    near(mass, (8000 * Math.PI * 0.1 ** 3) / 3);
    near(centre.x, 0);
    near(moments.y, 0.4 * mass * 0.3 * 0.3);
  });

  test("a link without a solid weighs nothing", (): void => {
    const { mass, moments } = AutoMoviePhysicsMassAssuming.assume({ solids: [] });
    assert.deepEqual([mass, moments], [0, { x: 0, y: 0, z: 0 }]);
  });

  test("weighs box, capsule, and closed mesh solids across length rescaling and falls back on zero-volume meshes", (): void => {
    const still = { x: 0, y: 0, z: 0, w: 1 };
    const at = (x: number, y: number, z: number) => ({ position: { x, y, z }, rotation: still });
    const sL: number = 2.5;
    const shapes = (scale: number): readonly IAutoMovieRigSolid[] => [
      { kind: "box", id: "slab", material: "wood", halfExtents: { x: 0.1 * scale, y: 0.2 * scale, z: 0.15 * scale }, transform: at(0.3 * scale, -0.1 * scale, 0.2 * scale) },
      { kind: "capsule", id: "rod", material: "wood", radius: 0.05 * scale, halfLength: 0.2 * scale, transform: at(-0.2 * scale, 0.1 * scale, 0) },
      {
        kind: "mesh",
        id: "tet",
        material: "wood",
        closed: true,
        transform: at(0, 0.2 * scale, -0.1 * scale),
        positions: Float64Array.from([0, 0, 0, 0.2, 0, 0, 0, 0.2, 0, 0, 0, 0.2].map((v) => v * scale)),
        indices: Uint32Array.of(0, 2, 1, 0, 1, 3, 0, 3, 2, 1, 2, 3),
      },
    ];
    const expectedBase = [
      // Box 0.2 x 0.4 x 0.3 at water density 1000 kg/m^3 -> 24 kg, sphere r^2 = 0.0725 -> I = 0.696 kg*m^2.
      { mass: 24, centre: { x: 0.3, y: -0.1, z: 0.2 }, moment: (2 / 5) * 24 * (0.01 + 0.04 + 0.0225) },
      // Capsule r = 0.05, h = 0.2 -> V = pi * 0.05^2 * (0.4 + 0.2/3), sphere r = 0.25.
      {
        mass: 1000 * Math.PI * 0.05 * 0.05 * (0.4 + (4 / 3) * 0.05),
        centre: { x: -0.2, y: 0.1, z: 0 },
        moment: (2 / 5) * (1000 * Math.PI * 0.05 * 0.05 * (0.4 + (4 / 3) * 0.05)) * 0.25 * 0.25,
      },
      // Right tetrahedron a = 0.2 -> V = 0.2^3 / 6 -> 4/3 kg, AABB midpoint (0.1, 0.3, 0), sphere r^2 = 0.03.
      { mass: 1000 * (0.008 / 6), centre: { x: 0.1, y: 0.3, z: 0 }, moment: (2 / 5) * (1000 * (0.008 / 6)) * 0.03 },
    ] as const;
    for (let i: number = 0; i < 3; ++i) {
      const base = AutoMoviePhysicsMassAssuming.assume({ solids: [shapes(1)[i]!] });
      const scaled = AutoMoviePhysicsMassAssuming.assume({ solids: [shapes(sL)[i]!] });
      const exp = expectedBase[i]!;
      near(base.mass, exp.mass);
      near(base.centre.x, exp.centre.x);
      near(base.centre.y, exp.centre.y);
      near(base.centre.z, exp.centre.z);
      near(base.moments.x, exp.moment);
      near(base.moments.y, exp.moment);
      near(base.moments.z, exp.moment);
      near(scaled.mass, base.mass * sL ** 3);
      near(scaled.centre.x, base.centre.x * sL);
      near(scaled.centre.y, base.centre.y * sL);
      near(scaled.centre.z, base.centre.z * sL);
      near(scaled.moments.x, base.moments.x * sL ** 5);
    }

    // An open sheet bounds no volume, so mass falls back to 1 kg while inertia radius scales with length.
    const open = (scale: number): IAutoMovieRigSolid => ({
      kind: "mesh",
      id: "sheet",
      material: "cloth",
      closed: false,
      transform: at(0, 0, 0),
      positions: Float64Array.from([0, 0, 0, scale, 0, 0, 0, scale, 0]),
      indices: Uint32Array.of(0, 1, 2),
    });
    const openBase = AutoMoviePhysicsMassAssuming.assume({ solids: [open(1)] });
    const openScaled = AutoMoviePhysicsMassAssuming.assume({ solids: [open(sL)] });
    assert.equal(openBase.mass, 1);
    assert.equal(openScaled.mass, 1);
    near(openScaled.moments.x, openBase.moments.x * sL ** 2);
  });
});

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
});

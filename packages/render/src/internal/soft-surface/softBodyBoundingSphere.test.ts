import type { IAutoMovieSoftBodySurface } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { softBodyBoundingSphere } from "./softBodyBoundingSphere";

function surface(bounds: IAutoMovieSoftBodySurface["bounds"]): IAutoMovieSoftBodySurface {
  return { bounds } as IAutoMovieSoftBodySurface;
}

describe("softBodyBoundingSphere", (): void => {
  test("is the empty sphere at the origin for a surface without bounds", (): void => {
    const sphere = softBodyBoundingSphere(surface(null));
    assert.deepEqual(sphere.center.toArray(), [0, 0, 0]);
    assert.equal(sphere.radius, 0);
  });

  test("centres on the box and reaches its corners", (): void => {
    const sphere = softBodyBoundingSphere(surface({ min: { x: -1, y: 0, z: 2 }, max: { x: 1, y: 2, z: 4 } }));
    assert.deepEqual(sphere.center.toArray(), [0, 1, 3]);
    assert.equal(sphere.radius, Math.sqrt(12) / 2);
  });
});

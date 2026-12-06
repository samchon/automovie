import type { IAutoMovieResolvedBone, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanLapSitePoint } from "./humanLapSitePoint";

describe("humanLapSitePoint", () => {
  test("places a bone-local point by the bone's world rotation, then its world position", () => {
    // A quarter turn about +Y takes local +Z to world +X.
    const bone: IAutoMovieResolvedBone = {
      bone: "leftUpperLeg",
      localRotation: { x: 0, y: 0, z: 0, w: 1 },
      worldPosition: { x: 0.1, y: 0.9, z: 0 },
      worldRotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
    };
    const placed: IAutoMovieVector3 = humanLapSitePoint({ x: 0, y: 0, z: 0.2 }, bone);
    assert.ok(Math.abs(placed.x - 0.3) < 1e-15);
    assert.ok(Math.abs(placed.y - 0.9) < 1e-15);
    assert.ok(Math.abs(placed.z) < 1e-15);
  });
});

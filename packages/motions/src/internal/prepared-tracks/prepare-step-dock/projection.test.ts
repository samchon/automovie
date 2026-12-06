import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import type { ISurface } from "./ISurface";
import { projection } from "./projection";

describe("projection", () => {
  test("projects a level rectangle's corners in x-major order", () => {
    const s: ISurface = surface({ x: 10, y: 0, z: 5 }, {
      x: 0,
      y: 0,
      z: 0,
      w: 1,
    });
    assert.deepEqual(projection(s, { x: 1, y: 0, z: 0 }), [8, 8, 12, 12]);
    assert.deepEqual(projection(s, { x: 0, y: 0, z: 1 }), [4, 6, 4, 6]);
  });

  test("turns the corners with the surface before projecting", () => {
    // A quarter turn about +y carries a local (x, 0, z) to (z, 0, -x).
    const s: ISurface = surface({ x: 10, y: 0, z: 5 }, {
      x: 0,
      y: Math.SQRT1_2,
      z: 0,
      w: Math.SQRT1_2,
    });
    const along: number[] = projection(s, { x: 0, y: 0, z: 1 });
    [7, 7, 3, 3].forEach((expected: number, i: number): void =>
      assert.ok(Math.abs(along[i]! - expected) < 1e-12, `corner ${i}`),
    );
    const across: number[] = projection(s, { x: 1, y: 0, z: 0 });
    [9, 11, 9, 11].forEach((expected: number, i: number): void =>
      assert.ok(Math.abs(across[i]! - expected) < 1e-12, `corner ${i}`),
    );
  });
});

/** A 4 m by 2 m rectangle (half-extents x 2, z 1) at `origin`. */
function surface(
  origin: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
): ISurface {
  return {
    axis: "from",
    frame: () => ({ position: origin, rotation }),
    propFrame: { position: origin, rotation },
    rests: true,
    origin,
    rotation,
    localRotation: { x: 0, y: 0, z: 0, w: 1 },
    x: 2,
    z: 1,
  };
}

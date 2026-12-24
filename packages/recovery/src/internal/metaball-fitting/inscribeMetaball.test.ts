import { nclose } from "@automovie/config";
import type { AutoMovieVector3Tuple as Point } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createMetaballBox } from "../test/createMetaballBox";
import type { IMetaballSphere } from "./IMetaballSphere";
import type { IMetaballSurface } from "./IMetaballSurface";
import { inscribeMetaball } from "./inscribeMetaball";

describe("inscribeMetaball", (): void => {
  const surface: IMetaballSurface = createMetaballBox([2, 4, 6]);

  test("takes the half width of a box whichever wall it touches", (): void => {
    for (const [centroid, normal, thickness, center] of [
      [[1, 0, 0], [1, 0, 0], 2, [0, 0, 0]],
      // The ball through both ends would be three wide.
      [[0, 0, 3], [0, 0, 1], 6, [0, 0, 2]],
      [[0, -2, 0], [0, -1, 0], 4, [0, -1, 0]],
    ] as [Point, Point, number, Point][]) {
      const sphere: IMetaballSphere = inscribeMetaball(surface, { centroid, normal, thickness }, 1e-6);
      assert.ok(nclose(sphere.size, 1, 1e-6), `${sphere.size}`);
      for (const [axis, value] of center.entries())
        assert.ok(nclose(sphere.center[axis]!, value, 1e-6), `${sphere.center}`);
    }
  });

  test("lets the surface reach into the ball by the tolerance", (): void => {
    // Near an edge the exact ball is as small as the distance to it.
    const probe = { centroid: [0.99, 0, 3] as Point, normal: [0, 0, 1] as Point, thickness: 6 };
    assert.ok(nclose(inscribeMetaball(surface, probe, 1e-9).size, 0.01, 1e-8));
    const loose: number = inscribeMetaball(surface, probe, 0.5).size;
    // The wall lies 0.01 from the axis, so a radius of 0.51 is the last allowed.
    assert.ok(loose > 0.01 && loose <= 0.51, `${loose}`);
  });
});

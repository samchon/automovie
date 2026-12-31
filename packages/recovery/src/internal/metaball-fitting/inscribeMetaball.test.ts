import { nclose } from "@automovie/config";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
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
    ] as [AutoMovieVector3Tuple, AutoMovieVector3Tuple, number, AutoMovieVector3Tuple][]) {
      const sphere: IMetaballSphere = inscribeMetaball(surface, { centroid, normal, thickness }, 1e-6);
      assert.ok(nclose(sphere.size, 1, 1e-6), `${sphere.size}`);
      for (const [axis, value] of center.entries())
        assert.ok(nclose(sphere.center[axis]!, value, 1e-6), `${sphere.center}`);
    }
  });

  test("lets the surface reach into the ball by the tolerance", (): void => {
    // Near an edge the exact ball is as small as the distance to it.
    const probe = { centroid: [0.99, 0, 3] as AutoMovieVector3Tuple, normal: [0, 0, 1] as AutoMovieVector3Tuple, thickness: 6 };
    assert.ok(nclose(inscribeMetaball(surface, probe, 1e-9).size, 0.01, 1e-8));
    const loose: number = inscribeMetaball(surface, probe, 0.5).size;
    // The wall lies 0.01 from the axis, so a radius of 0.51 is the last allowed.
    assert.ok(loose > 0.01 && loose <= 0.51, `${loose}`);
  });

  test("bounds shrinking iterations and exits when a step stops shrinking", (): void => {
    let calls: number = 0;
    // Adversarial surface whose nearest point shrinks radius by only 1e-4 per step
    // (exceeding tolerance 1e-9 so an unbounded while(true) loop runs hundreds of steps).
    const slow: Pick<IMetaballSurface, "nearest"> = {
      nearest(center: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
        ++calls;
        if (calls > 200) throw new Error("inscribeMetaball exceeded 200 unbounded iterations");
        const r: number = 1 - center[0];
        const nextR: number = r - 1e-4;
        // Choose deepest point on the sphere of radius nextR centered at (1 - nextR, 0, 0)
        // at angle so chord^2 / (-2 n.chord) = nextR.
        const dx: number = -nextR;
        const dy: number = nextR;
        return [1 + dx, dy, 0];
      },
    };
    const result: IMetaballSphere = inscribeMetaball(
      slow,
      { centroid: [1, 0, 0], normal: [1, 0, 0], thickness: 2 },
      1e-9,
    );
    assert.ok(calls <= 65, `expected <= 65 calls, got ${calls}`);
    assert.ok(result.size > 0 && result.size <= 1);
    assert.ok(nclose(result.center[0] + result.size, 1, 1e-12));
    assert.ok(result.unresolved !== undefined && result.unresolved > 1e-9);
  });
});

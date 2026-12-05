import { AutoMovieRenderFluidSurface } from "@automovie/render";

import { assert, describe, test } from "../../../../test/src/support/unit";

describe("AutoMovieRenderFluidSurface", (): void => {
  test("builds a water surface and a spray through the package entry", (): void => {
    const surface = AutoMovieRenderFluidSurface.buildFluidSurfaceObject({
      surface: {
        domain: "pond",
        step: 0,
        mesh: { positions: [0, 0, 0, 1, 0, 0, 0, 0, 1], normals: null, uvs: null, indices: [0, 1, 2], skin: null },
        flow: [0, 0, 0, 0, 0, 0],
        bounds: { min: { x: 0, y: 0, z: 0 }, max: { x: 1, y: 0, z: 1 } },
      },
    });
    assert.deepEqual(Array.from(surface.object.geometry.getIndex()!.array), [0, 1, 2]);
    surface.dispose();
    const spray = AutoMovieRenderFluidSurface.buildSprayObject({
      sample: {
        step: 1,
        time: 0.125,
        particles: [{ spray: "jet", index: 0, position: { x: 1, y: 2, z: 3 }, ageRatio: 0.5, size: 0.02 }],
      },
    });
    assert.deepEqual([spray.count(), spray.object.visible], [1, true]);
    spray.dispose();
  });
});

import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IMetaballSampling } from "./IMetaballSampling";
import type { IMetaballSurface } from "./IMetaballSurface";
import { prepareMetaballSurface } from "./prepareMetaballSurface";
import { sampleMetaballSurface } from "./sampleMetaballSurface";

describe("sampleMetaballSurface", (): void => {
  // A unit cube, two triangles for each side, the top last.
  const corners: AutoMovieVector3Tuple[] = [
    [0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0],
    [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1],
  ];
  const sides: AutoMovieVector3Tuple[] = [
    [0, 2, 1], [0, 3, 2], [0, 1, 5], [0, 5, 4], [1, 2, 6], [1, 6, 5],
    [2, 3, 7], [2, 7, 6], [3, 0, 4], [3, 4, 7], [4, 5, 6], [4, 6, 7],
  ];

  test("gives every face of a closed cube its share and the depth behind it", (): void => {
    const surface: IMetaballSurface = prepareMetaballSurface(corners, sides, false, 1, 1);
    assert.deepEqual([surface.diagnostics, surface.euler, surface.shells], [[], 2, 1]);
    const { probes, skipped }: IMetaballSampling = sampleMetaballSurface(surface, 0.1, 100);
    assert.equal(skipped, 0);
    assert.equal(probes.length, 12);
    for (const { weight, thickness } of probes)
      assert.ok(nclose(weight, 1 / 12, 1e-12) && nclose(thickness, 1, 1e-12));
  });

  test("skips the bottom of a cube without a lid and shares its weight", (): void => {
    const surface: IMetaballSurface = prepareMetaballSurface(corners, sides.slice(0, 10), false, 1, 1);
    assert.deepEqual(surface.diagnostics, ["Open edges: 4."]);
    const { probes, skipped }: IMetaballSampling = sampleMetaballSurface(surface, 0.1, 100);
    // One of the five sides that are left has no wall behind it.
    assert.ok(nclose(skipped, 1 / 5, 1e-12));
    assert.equal(probes.length, 8);
    for (const { weight, normal } of probes)
      assert.ok(nclose(weight, 1 / 8, 1e-12) && normal[2] === 0);
  });
});

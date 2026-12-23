import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieFilmResponse } from "@automovie/film";
import * as THREE from "three";

import { readRendererOptics } from "./readRendererOptics";

describe("readRendererOptics", (): void => {
  test("scales light by the renderer's exposure and names its curve", (): void => {
    for (const exposure of [0.25, 1, 3]) {
      const optics: ReturnType<typeof readRendererOptics> = readRendererOptics({
        toneMapping: THREE.AgXToneMapping,
        toneMappingExposure: exposure,
      });
      assert.equal(optics.toneMapping, "agx");
      const matrix: number[] = AutoMovieFilmResponse.autoMovieFilmResponseMatrix(optics);
      for (const [index, value] of matrix.entries())
        assert.ok(Math.abs(value - (index % 4 === 0 ? exposure : 0)) < 1e-12);
    }
  });

  test("refuses a curve the film does not have", (): void => {
    assert.throws(
      (): unknown => readRendererOptics({ toneMapping: THREE.ReinhardToneMapping, toneMappingExposure: 1 }),
      /none of the film's curves/u,
    );
  });
});

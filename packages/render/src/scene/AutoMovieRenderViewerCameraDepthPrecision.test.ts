import { AutoMovieRenderViewerCameraDepthPrecision } from "@automovie/render";
import * as THREE from "three";

import { createDepthPrecisionRendererDouble } from "../../../../test/src/support/render/createDepthPrecisionRendererDouble";
import { assert, describe, test } from "../../../../test/src/support/unit";

describe("AutoMovieRenderViewerCameraDepthPrecision", (): void => {
  test("evaluates and asserts depth precision through the package entry", (): void => {
    const props = {
      renderer: createDepthPrecisionRendererDouble(24),
      source: { id: "main", near: 0.25, far: 250, depthPrecision: { minimumDepthBits: 24, maximumStepMeters: 0.1 } },
      realized: new THREE.PerspectiveCamera(45, 1, 0.25, 250),
    };
    assert.equal(AutoMovieRenderViewerCameraDepthPrecision.evaluate(props).status, "satisfied");
    assert.equal(AutoMovieRenderViewerCameraDepthPrecision.assert(props).passed, true);
  });
});

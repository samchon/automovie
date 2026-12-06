import * as THREE from "three";

import { createDepthPrecisionRendererDouble } from "../../../../../tooling/test-runner/src/support/render/createDepthPrecisionRendererDouble";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { assertViewerCameraDepthPrecision } from "./assertViewerCameraDepthPrecision";

describe("assertViewerCameraDepthPrecision", (): void => {
  const source = {
    id: "main",
    near: 0.25,
    far: 250,
    depthPrecision: { minimumDepthBits: 24, maximumStepMeters: 0.1 },
  };

  test("returns the passing report", (): void => {
    const report = assertViewerCameraDepthPrecision({
      renderer: createDepthPrecisionRendererDouble(24),
      source,
      realized: new THREE.PerspectiveCamera(45, 1, 0.25, 250),
    });
    assert.deepEqual([report.status, report.passed], ["satisfied", true]);
  });

  test("throws with the status, both clips, the projection and the bit counts", (): void => {
    assert.throws(
      (): unknown =>
        assertViewerCameraDepthPrecision({
          renderer: createDepthPrecisionRendererDouble(16),
          source,
          realized: new THREE.PerspectiveCamera(45, 1, 0.25, 251),
        }),
      {
        message:
          'Camera depth precision refused "main": projection-mismatch; ' +
          "clip 0.25..250m became 0.25..251m on standard depth with 16 bits (minimum 24).",
      },
    );
  });
});

import type { IAutoMovieCamera } from "@automovie/interface";
import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createDepthPrecisionRendererDouble as depthRenderer } from "../../../../../tooling/test-runner/src/support/render/createDepthPrecisionRendererDouble";
import { evaluateViewerCameraDepthPrecision } from "./evaluateViewerCameraDepthPrecision";

type Source = Pick<IAutoMovieCamera, "id" | "near" | "far" | "depthPrecision">;
type Status = ReturnType<typeof evaluateViewerCameraDepthPrecision>["status"];

describe("evaluateViewerCameraDepthPrecision", (): void => {
  const source: Source = {
    id: "main",
    near: 0.25,
    far: 250,
    depthPrecision: { minimumDepthBits: 24, maximumStepMeters: 0.1 },
  };

  function status(
    props: { source?: Source; far?: number; bits?: number | null; logarithmic?: boolean; reversed?: boolean } = {},
  ): Status {
    const declared: Source = props.source ?? source;
    return evaluateViewerCameraDepthPrecision({
      renderer: depthRenderer(props.bits === undefined ? 24 : props.bits, props.logarithmic, props.reversed),
      source: declared,
      realized: new THREE.PerspectiveCamera(45, 1, declared.near, props.far ?? declared.far),
    }).status;
  }

  test("reports a matching standard projection with enough bits as satisfied", (): void => {
    assert.deepEqual(
      evaluateViewerCameraDepthPrecision({
        renderer: depthRenderer(32),
        source,
        realized: new THREE.PerspectiveCamera(45, 1, 0.25, 250),
      }),
      {
        camera: "main",
        sourceNear: 0.25,
        sourceFar: 250,
        realizedNear: 0.25,
        realizedFar: 250,
        minimumDepthBits: 24,
        observedDepthBits: 32,
        projection: "standard",
        status: "satisfied",
        passed: true,
      },
    );
  });

  test("refuses a source outside its clip and precision domains", (): void => {
    const precision = (minimumDepthBits: number, maximumStepMeters: number = 0.1): Source => ({
      ...source,
      depthPrecision: { minimumDepthBits, maximumStepMeters },
    });
    const cases: readonly (readonly [string, Source, Status])[] = [
      ["near 0", { ...source, near: 0 }, "invalid-source"],
      ["far at near", { ...source, near: 1, far: 1 }, "invalid-source"],
      ["no bits", precision(0), "invalid-source"],
      // 2^53 - 1 levels is the largest exact integer count; one more bit is not.
      ["53 bits", precision(53), "insufficient-capability"],
      ["54 bits", precision(54), "invalid-source"],
      ["no step", precision(24, 0), "invalid-source"],
    ];
    for (const [name, declared, expected] of cases) assert.equal(status({ source: declared }), expected, name);
  });

  test("names the first unmet condition after a valid source", (): void => {
    const cases: readonly (readonly [string, Status, Status])[] = [
      ["clip changed", status({ far: 251 }), "projection-mismatch"],
      ["logarithmic", status({ logarithmic: true }), "nonstandard-projection"],
      ["reversed", status({ reversed: true }), "nonstandard-projection"],
      // A clip mismatch is named before the projection or the capability.
      ["mismatch first", status({ far: 251, reversed: true, bits: 8 }), "projection-mismatch"],
      ["no reading", status({ bits: null }), "invalid-capability"],
      ["negative reading", status({ bits: -1 }), "invalid-capability"],
      ["one bit short", status({ bits: 23 }), "insufficient-capability"],
      ["exactly enough", status({ bits: 24 }), "satisfied"],
    ];
    for (const [name, actual, expected] of cases) assert.equal(actual, expected, name);
  });

  test("names the projection each capability pair selects", (): void => {
    const projection = (logarithmic: boolean, reversed: boolean): string =>
      evaluateViewerCameraDepthPrecision({
        renderer: depthRenderer(24, logarithmic, reversed),
        source,
        realized: new THREE.PerspectiveCamera(45, 1, 0.25, 250),
      }).projection;
    assert.deepEqual(
      [projection(false, false), projection(true, false), projection(false, true), projection(true, true)],
      ["standard", "logarithmic", "reversed", "logarithmic-reversed"],
    );
  });
});

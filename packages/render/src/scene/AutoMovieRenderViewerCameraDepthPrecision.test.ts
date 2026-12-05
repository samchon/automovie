import type { IAutoMovieCamera } from "@automovie/interface";
import * as THREE from "three";

import { nclose } from "../../../../test/src/support/numeric/nclose";
import { namedFacts } from "../../../../test/src/features/internal/predicates";
import {
  throwsError,
} from "../../../../test/src/features/internal/throwsError";
import { assert, test } from "../../../../test/src/support/unit";
import {
  AutoMovieRenderViewerCameraDepthPrecision,
  type IAutoMovieRenderDepthPrecisionRenderer,
} from "../index";

test("three camera clips and supplied capability operands retain addressed admission", (): void => {
  /** The camera constructor and report preserve the given exact clip endpoints. */
  const CLIP_TOLERANCE: number = 0;

  function sourceCamera(
    overrides: Partial<IAutoMovieCamera> = {},
  ): IAutoMovieCamera {
    const camera: IAutoMovieCamera = {
      id: "camera-main",
      transform: {
        translation: { x: 0, y: 1, z: 10 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
      fovY: 45,
      near: 0.25,
      far: 250,
      depthPrecision: { minimumDepthBits: 24, maximumStepMeters: 0.1 },
      ...overrides,
    };
    camera.depthPrecision = overrides.depthPrecision ?? camera.depthPrecision;
    return camera;
  }

  function realizedCamera(
    source: IAutoMovieCamera = sourceCamera(),
  ): THREE.PerspectiveCamera {
    return new THREE.PerspectiveCamera(source.fovY, 1, source.near, source.far);
  }

  function renderer(
    bits: unknown,
    logarithmic: boolean = false,
    reversed: boolean = false,
  ): IAutoMovieRenderDepthPrecisionRenderer {
    const depthBits: WebGLRenderingContext["DEPTH_BITS"] = 0x0d56;
    return {
      capabilities: {
        logarithmicDepthBuffer: logarithmic,
        reversedDepthBuffer: reversed,
      },
      getContext: (): Pick<
        WebGLRenderingContext,
        "DEPTH_BITS" | "getParameter"
      > => ({
        DEPTH_BITS: depthBits,
        getParameter: (parameter: number): unknown =>
          parameter === depthBits ? bits : null,
      }),
    };
  }

  /**
   * Local authored camera and capability operands for the portable observation
   * seam.
   */
  type EvaluateProps = {
    source?: IAutoMovieCamera;
    realized?: THREE.PerspectiveCamera;
    bits?: unknown;
    logarithmic?: boolean;
    reversed?: boolean;
  };

  function evaluate(
    props: EvaluateProps,
  ): ReturnType<typeof AutoMovieRenderViewerCameraDepthPrecision.evaluate> {
    const source: IAutoMovieCamera = props.source ?? sourceCamera();
    return AutoMovieRenderViewerCameraDepthPrecision.evaluate({
      renderer: renderer(props.bits ?? 24, props.logarithmic, props.reversed),
      source,
      realized: props.realized ?? realizedCamera(source),
    });
  }

  const accepted: ReturnType<typeof evaluate> = evaluate({});
  assert.deepEqual(
    {
      camera: accepted.camera,
      minimumDepthBits: accepted.minimumDepthBits,
      observedDepthBits: accepted.observedDepthBits,
      projection: accepted.projection,
      status: accepted.status,
      passed: accepted.passed,
    },
    {
      camera: "camera-main",
      minimumDepthBits: 24,
      observedDepthBits: 24,
      projection: "standard",
      status: "satisfied",
      passed: true,
    },
    "matching authored and native clips pass with standard 24-bit depth",
  );
  assert.equal(
    accepted.sourceNear !== null &&
      accepted.sourceFar !== null &&
      accepted.realizedNear !== null &&
      accepted.realizedFar !== null &&
      nclose(accepted.sourceNear, 0.25, CLIP_TOLERANCE) &&
      nclose(accepted.sourceFar, 250, CLIP_TOLERANCE) &&
      nclose(accepted.realizedNear, 0.25, CLIP_TOLERANCE) &&
      nclose(accepted.realizedFar, 250, CLIP_TOLERANCE),
    true,
    "authored and realized clip values are preserved",
  );

  const mismatched: THREE.PerspectiveCamera = realizedCamera();
  mismatched.far = 251;
  assert.deepEqual(
    [evaluate({ realized: mismatched }).status, evaluate({ bits: 23 }).status],
    ["projection-mismatch", "insufficient-capability"],
    "near/far mismatch and insufficient supplied bits are distinct refusals",
  );

  assert.deepEqual(
    [
      evaluate({ logarithmic: true }).projection,
      evaluate({ reversed: true }).projection,
      evaluate({ logarithmic: true, reversed: true }).projection,
    ],
    ["logarithmic", "reversed", "logarithmic-reversed"],
    "non-standard depth modes cannot impersonate the fixed-point metric",
  );

  assert.deepEqual(
    [evaluate({ bits: -1 })].map(
      (
        report: ReturnType<typeof evaluate>,
      ): ReturnType<typeof evaluate>["status"] => report.status,
    ),
    ["invalid-capability"],
    "invalid supplied capability observations stay addressed",
  );

  const invalidSources: IAutoMovieCamera[] = [
    sourceCamera({ near: 0 }),
    sourceCamera({ near: 1, far: 1 }),
    sourceCamera({
      depthPrecision: { minimumDepthBits: 0, maximumStepMeters: 1 },
    }),
    sourceCamera({
      depthPrecision: { minimumDepthBits: 54, maximumStepMeters: 1 },
    }),
    sourceCamera({
      depthPrecision: { minimumDepthBits: 24, maximumStepMeters: 0 },
    }),
  ];
  assert.equal(
    invalidSources.every(
      (source: IAutoMovieCamera): boolean =>
        evaluate({ source }).status === "invalid-source",
    ),
    true,
    "malformed portable camera operands never become viewer capability passes",
  );

  // An infinite far plane is a legitimate realized camera; it has no finite
  // number to report.
  const infiniteRealized: THREE.PerspectiveCamera = realizedCamera();
  infiniteRealized.far = Number.POSITIVE_INFINITY;
  const serializable: ReturnType<typeof evaluate> = evaluate({
    realized: infiniteRealized,
  });
  assert.equal(
    serializable.realizedFar === Number.POSITIVE_INFINITY,
    true,
    "an infinite far plane is reported as unbounded",
  );

  assert.deepEqual(
    namedFacts([
      [
        "pass",
        (): boolean =>
          AutoMovieRenderViewerCameraDepthPrecision.assert({
            renderer: renderer(24),
            source: sourceCamera(),
            realized: realizedCamera(),
          }).passed,
      ],
      [
        "refuse",
        (): boolean =>
          throwsError(
            (): ReturnType<
              typeof AutoMovieRenderViewerCameraDepthPrecision.assert
            > =>
              AutoMovieRenderViewerCameraDepthPrecision.assert({
                renderer: renderer(16),
                source: sourceCamera(),
                realized: realizedCamera(),
              }),
          ),
      ],
    ]),
    { pass: true, refuse: true },
    "assertion returns the passing report and throws the exact negative twin",
  );
});

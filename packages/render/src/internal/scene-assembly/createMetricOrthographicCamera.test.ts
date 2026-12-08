import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieRenderSceneLayout } from "../../index";
import * as THREE from "three";

import { nclose } from "@automovie/config";

/**
 * Native calibrated projection preserves physical pixel charts and inverse
 * rays.
 *
 * Scenarios:
 *
 * 1. Multiple azimuths, noncentral principal points and unequal image dimensions
 *    project independent world points correctly at ordinary and tiny positive
 *    camera distances.
 * 2. Native inverse projection returns the same pixel and parallel viewing
 *    direction at different depths.
 * 3. Invalid pitch, sparse principal points, collapsed native inverses and
 *    unordered depth limits refuse.
 *
 */
test("frames a metric orthographic view at the requested metres per pixel", (): void => {
  const base: Parameters<
    typeof AutoMovieRenderSceneLayout.createMetricOrthographicCamera
  >[0] = {
    width: 320,
    height: 240,
    pixelPitchMeters: 0.0004,
    principalPointPx: { x: 133, y: 201 },
    azimuthRadians: 0,
    distanceMeters: 1,
    nearMeters: 0.01,
    farMeters: 2,
  };
  for (const sample of [1, 1e-200].flatMap(
    (distance: number): { distance: number; angle: number }[] =>
      [0, Math.PI / 2, Math.PI, 0.37, -1.13].map(
        (angle: number): { distance: number; angle: number } => ({
          distance,
          angle,
        }),
      ),
  )) {
    const angle: number = sample.angle;
    const camera: THREE.OrthographicCamera =
      AutoMovieRenderSceneLayout.createMetricOrthographicCamera({
        ...base,
        distanceMeters: sample.distance,
        azimuthRadians: angle,
      });
    for (const point of [
      [0, 0, 0],
      [0.012, 0.033, -0.008],
      [-0.02, -0.011, 0.017],
    ]) {
      const ndc: THREE.Vector3 = new THREE.Vector3(
        point[0],
        point[1],
        point[2],
      ).project(camera);
      const u: number = ((ndc.x + 1) * base.width) / 2,
        v: number = ((1 - ndc.y) * base.height) / 2;
      assert.ok(nclose(
          u,
          base.principalPointPx.x +
            (Math.cos(angle) * point[0] + Math.sin(angle) * point[2]) /
              base.pixelPitchMeters,
          1e-9,
        ) &&
          nclose(
            v,
            base.principalPointPx.y - point[1] / base.pixelPitchMeters,
            1e-9,
          ),
      );
      const a: THREE.Vector3 = new THREE.Vector3(ndc.x, ndc.y, -0.7).unproject(
        camera,
      ),
        b: THREE.Vector3 = new THREE.Vector3(ndc.x, ndc.y, 0.6).unproject(
          camera,
        );
      const ray: THREE.Vector3 = b.clone().sub(a).normalize();
      assert.ok(nclose(ray.y, 0, 1e-12) &&
          nclose(
            ray.dot(new THREE.Vector3(-Math.sin(angle), 0, Math.cos(angle))),
            -1,
            1e-12,
          ),
      );
      assert.ok(nclose(a.project(camera).x, ndc.x, 1e-12) &&
          nclose(b.project(camera).y, ndc.y, 1e-12),
      );
    }
  }
  const CHART: string =
    "A horizontal metric pixel chart and positive ordered depth limits are required";
  const inputs: [
    Parameters<typeof AutoMovieRenderSceneLayout.createMetricOrthographicCamera>[0],
    string,
  ][] = [
    [{ ...base, pixelPitchMeters: 0 }, CHART],
    [{ ...base, farMeters: base.nearMeters }, CHART],
    [
      { ...base, pixelPitchMeters: 1e308 },
      "Metric orthographic frustum exceeds representable chart limits",
    ],
    [
      {
        ...base,
        width: 2,
        height: 2,
        principalPointPx: { x: 1, y: 1 },
        pixelPitchMeters: 1e110,
        nearMeters: 1,
        farMeters: 1e110,
      },
      "Metric orthographic native projection or inverse exceeds the matrix element limit or is singular",
    ],
  ];
  for (const [input, message] of inputs)
    // Only the camera's own refusal counts; any other error is a crash.
    assert.throws(
      (): unknown => AutoMovieRenderSceneLayout.createMetricOrthographicCamera(input),
      (error: unknown): boolean => error instanceof Error && error.message === message,
      message,
    );
});

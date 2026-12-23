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

test("draws a plan, a slope and a side view to scale at any centre", (): void => {
  const bounds = {
    min: { x: 295, y: 0, z: -206 },
    max: { x: 305, y: 7, z: -194 },
  };
  const chart = {
    width: 1600, height: 1200, pixelPitchMeters: 0.01,
    centerMeters: { x: 300, y: 0, z: -200 }, bounds,
  };
  function pixel(
    camera: THREE.OrthographicCamera,
    x: number, y: number, z: number,
  ): THREE.Vector3 {
    const ndc: THREE.Vector3 = new THREE.Vector3(x, y, z).project(camera);
    // Every point of the box lies between the clips.
    assert.ok(Math.abs(ndc.z) < 1);
    return new THREE.Vector3(((ndc.x + 1) * chart.width) / 2, ((1 - ndc.y) * chart.height) / 2, 0);
  }
  // From above, a wall of 4 m is 400 pixels long and the centre is the middle.
  const plan: THREE.OrthographicCamera = AutoMovieRenderSceneLayout.createMetricOrthographicCamera({
    ...chart, direction: { x: 0, y: -1, z: 0 },
  });
  assert.ok(nclose(pixel(plan, 298, 3, -200).distanceTo(pixel(plan, 302, 3, -200)), 400, 1e-6));
  assert.ok(pixel(plan, 300, 0, -200).distanceTo(new THREE.Vector3(800, 600, 0)) < 1e-6);
  // Seen square to a slope of 30 degrees, a rafter keeps its length.
  const slope: THREE.OrthographicCamera = AutoMovieRenderSceneLayout.createMetricOrthographicCamera({
    ...chart, direction: { x: 0.5, y: -Math.sqrt(3) / 2, z: 0 },
  });
  assert.ok(nclose(
    pixel(slope, 300, 5, -200).distanceTo(pixel(slope, 300 - Math.sqrt(3), 4, -200)), 200, 1e-6,
  ));
  // The side view of the azimuth form is the free view along the same direction.
  const angle: number = 0.37;
  const old: THREE.OrthographicCamera = AutoMovieRenderSceneLayout.createMetricOrthographicCamera({
    width: 320, height: 240, pixelPitchMeters: 0.0004, principalPointPx: { x: 133, y: 201 },
    azimuthRadians: angle, distanceMeters: 1, nearMeters: 0.01, farMeters: 2,
  });
  const free: THREE.OrthographicCamera = AutoMovieRenderSceneLayout.createMetricOrthographicCamera({
    width: 320, height: 240, pixelPitchMeters: 0.0004, principalPointPx: { x: 133, y: 201 },
    centerMeters: { x: 0, y: 0, z: 0 },
    direction: { x: Math.sin(angle), y: 0, z: -Math.cos(angle) },
    bounds: { min: { x: -0.1, y: -0.1, z: -0.1 }, max: { x: 0.1, y: 0.1, z: 0.1 } },
  });
  const point: THREE.Vector3 = new THREE.Vector3(0.012, 0.033, -0.008);
  const [a, b] = [old, free].map((camera: THREE.OrthographicCamera): THREE.Vector3 => point.clone().project(camera));
  assert.ok(nclose(a!.x, b!.x, 1e-12) && nclose(a!.y, b!.y, 1e-12));
  // Aligned, a line at a whole multiple of the pitch falls on a pixel edge.
  const aligned: THREE.OrthographicCamera = AutoMovieRenderSceneLayout.createMetricOrthographicCamera({
    ...chart, centerMeters: { x: 300.0037, y: 0, z: -200.0021 }, direction: { x: 0, y: -1, z: 0 }, alignPixels: true,
  });
  const edge: number = pixel(aligned, 298, 0, -200).x;
  assert.ok(nclose(edge, Math.round(edge), 1e-6));
  assert.throws(
    (): unknown => AutoMovieRenderSceneLayout.createMetricOrthographicCamera({ ...chart, direction: { x: 0, y: 0, z: 0 } }),
    /direction to look along/u,
  );
});

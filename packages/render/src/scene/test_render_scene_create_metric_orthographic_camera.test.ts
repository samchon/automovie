import { AutoMovieRenderSceneLayout } from "@automovie/render";
import { TestValidator } from "@nestia/e2e";
import * as THREE from "three";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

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
 * @evidence contracts/development/common.md#meaningful-documentation Names calibrated forward and inverse rays, off-center image geometry, and admission refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Builds native orthographic cameras from typed pixel charts. Projects independent world coordinates, unprojects native points at multiple depths and attempts malformed camera definitions.
 * @evidence contracts/development/testing.md#independent-expectations Pixel pitch, principal point, azimuth and raster size provide an independent projection chart at both distances. An orthographic ray keeps the same image coordinates and parallel direction at different depths. Invalid spacing, principal point, matrix or clip ordering refuses.
 */
export function test_render_scene_create_metric_orthographic_camera(): void {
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
      TestValidator.predicate(
        "native pixels preserve metric chart",
        nclose(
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
      TestValidator.predicate(
        "inverse rays preserve horizontal parallel direction",
        nclose(ray.y, 0, 1e-12) &&
          nclose(
            ray.dot(new THREE.Vector3(-Math.sin(angle), 0, Math.cos(angle))),
            -1,
            1e-12,
          ),
      );
      TestValidator.predicate(
        "inverse depth leaves pixels unchanged",
        nclose(a.project(camera).x, ndc.x, 1e-12) &&
          nclose(b.project(camera).y, ndc.y, 1e-12),
      );
    }
  }
  const inputs: Parameters<
    typeof AutoMovieRenderSceneLayout.createMetricOrthographicCamera
  >[0][] = [
    { ...base, pixelPitchMeters: 0 },
    { ...base, farMeters: base.nearMeters },
    { ...base, pixelPitchMeters: 1e308 },
    {
      ...base,
      width: 2,
      height: 2,
      principalPointPx: { x: 1, y: 1 },
      pixelPitchMeters: 1e110,
      nearMeters: 1,
      farMeters: 1e110,
    },
  ];
  for (const input of inputs) {
    let refused: boolean = false;
    try {
      AutoMovieRenderSceneLayout.createMetricOrthographicCamera(input);
    } catch {
      refused = true;
    }
    TestValidator.predicate("invalid camera admission refuses", refused);
  }
}

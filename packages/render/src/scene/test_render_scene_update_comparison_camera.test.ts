import { AutoMovieRenderSubjectViewpoint } from "@automovie/render";
import { TestValidator } from "@nestia/e2e";
import * as THREE from "three";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * Paired inspection preserves equal projection at oblique and profile views.
 *
 * Scenarios:
 *
 * 1. Cardinal, opposite, high and low oblique cameras retain one parallel chart.
 * 2. Identical points separated along screen-right have equal vertical pixels and
 *    constant horizontal separation at different depths.
 * 3. Stale output zoom/view offsets are reset; invalid dimensions, source lenses,
 *    manual matrices, parent/scale transforms and collapsed charts refuse.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The cases describe paired views, independent projected offsets and the invalid geometry and camera states.
 * @evidence contracts/development/testing.md#behavioral-verification Checks that comparison preserves a common parallel projection at different depths, resets stale camera settings, and refuses unsupported inputs.
 * @evidence contracts/development/testing.md#independent-expectations Uses matched fixture points at differing depths and fixed screen-right offsets to expect equal vertical pixels and invariant horizontal separation.
 */
export function test_render_scene_update_comparison_camera(): void {
  const target: THREE.Vector3 = new THREE.Vector3(0.012, 0.05, -0.007);
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(
    35,
    1.2,
    0.001,
    2,
  );
  const comparison: THREE.OrthographicCamera = new THREE.OrthographicCamera();
  comparison.zoom = 2;
  comparison.setViewOffset(128, 128, 0, 0, 64, 128);
  const offset: THREE.Vector3 = new THREE.Vector3();
  for (const view of [
    [0, 0],
    [90, 0],
    [215, 20],
    [135, 55],
    [315, -35],
  ]) {
    const a: number = (view[0] * Math.PI) / 180,
      e: number = (view[1] * Math.PI) / 180;
    camera.position.set(
      target.x + 0.3 * Math.cos(e) * Math.sin(a),
      target.y + 0.3 * Math.sin(e),
      target.z + 0.3 * Math.cos(e) * Math.cos(a),
    );
    camera.lookAt(target);
    AutoMovieRenderSubjectViewpoint.updateComparisonCamera({
      perspective: camera,
      comparison,
      target,
      halfSeparation: 0.04,
      offset,
    });
    TestValidator.predicate(
      "parallel chart preserves target-plane scale and horizontal basis",
      nclose(comparison.top, 0.3 * Math.tan((35 * Math.PI) / 360), 1e-12) &&
        nclose(
          comparison.right,
          0.36 * Math.tan((35 * Math.PI) / 360),
          1e-12,
        ) &&
        comparison.zoom === 1 &&
        comparison.view?.enabled !== true &&
        nclose(offset.x, 0.04 * Math.cos(a), 1e-12) &&
        nclose(offset.y, 0, 1e-12) &&
        nclose(offset.z, -0.04 * Math.sin(a), 1e-12),
    );
    for (const xyz of [
      [-0.01, 0.01, 0.005],
      [0.015, 0.09, -0.009],
      [0.012, 0.05, -0.007],
    ]) {
      const point: THREE.Vector3 = new THREE.Vector3(xyz[0], xyz[1], xyz[2]);
      const left: THREE.Vector3 = point.clone().sub(offset).project(comparison);
      const right: THREE.Vector3 = point
        .clone()
        .add(offset)
        .project(comparison);
      TestValidator.predicate(
        "matched views keep equal vertical and constant horizontal projection",
        nclose(left.y, right.y, 1e-12) &&
          nclose(
            right.x - left.x,
            0.08 / (0.36 * Math.tan((35 * Math.PI) / 360)),
            1e-12,
          ),
      );
    }
  }
  for (const change of [
    "aspect",
    "zero-separation",
    "parent",
    "scale",
    "manual",
    "lens",
    "view",
    "output-parent",
    "output-scale",
    "output-manual",
    "gauge",
  ]) {
    const source: THREE.PerspectiveCamera = camera.clone();
    const destination: THREE.OrthographicCamera = comparison.clone();
    const frame: THREE.Vector3 = target.clone();
    if (change === "aspect") source.aspect = 0;
    if (change === "parent") new THREE.Group().add(source);
    if (change === "scale") source.scale.x = 2;
    if (change === "manual") source.matrixAutoUpdate = false;
    if (change === "lens") source.filmOffset = 1;
    if (change === "view") source.setViewOffset(128, 128, 1, 0, 64, 128);
    if (change === "output-parent") new THREE.Group().add(destination);
    if (change === "output-scale") destination.scale.y = 2;
    if (change === "output-manual") destination.matrixAutoUpdate = false;
    if (change === "gauge") {
      source.position.set(0, 0, 1e110);
      source.near = 1;
      source.far = 1e110;
    }
    let refused: boolean = false;
    try {
      AutoMovieRenderSubjectViewpoint.updateComparisonCamera({
        perspective: source,
        comparison: destination,
        target: frame,
        halfSeparation: change === "zero-separation" ? 0 : 0.04,
        offset,
      });
    } catch {
      refused = true;
    }
    TestValidator.predicate("unsupported comparison chart refuses", refused);
  }
}

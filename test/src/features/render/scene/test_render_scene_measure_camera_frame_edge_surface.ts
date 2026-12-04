import { AutoMovieRenderInspectionCamera } from "@automovie/render";
import { TestValidator } from "@nestia/e2e";
import * as THREE from "three";

/**
 * `measureCameraFrameEdgeSurface` checks whether a drawn surface beyond the
 * near plane lies outside a side of the frame.
 *
 * Scenarios:
 *
 * 1. A unit cube at the origin seen from 5 m through a 90 degree square lens is
 *    clear, with its 12 triangles examined.
 * 2. The cube at x = 5, straddling the right edge, is cut, and part of it remains
 *    visible.
 * 3. A budget of no triangles is over budget for the cut cube.
 * 4. A custom vertex reader can move a repeated corner across the right edge.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The camera scenario states the cube placement, the expected cut, and the triangle budget used to test all outcomes.
 * @evidence contracts/development/testing.md#behavioral-verification Checks that a centered cube is clear, an edge-crossing cube is cut with a visible remainder, and a zero-triangle budget refuses the cut measurement.
 * @evidence contracts/development/testing.md#independent-expectations Uses an ordinary cube's 12 triangles and the 90 degree lens with a 5 m center offset to specify the expected clear and cut outcomes.
 */
export function test_render_scene_measure_camera_frame_edge_surface(): void {
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(
    90,
    1,
    0.1,
    100,
  );
  camera.position.set(0, 0, 5);
  camera.updateMatrixWorld(true);
  const projection: THREE.Matrix4 = new THREE.Matrix4().multiplyMatrices(
    camera.projectionMatrix,
    camera.matrixWorldInverse,
  );
  const planes: THREE.Plane[] = new THREE.Frustum().setFromProjectionMatrix(
    projection,
  ).planes;
  function measure(
    cube: THREE.Mesh,
    triangleBudget: number,
  ): AutoMovieRenderInspectionCamera.IFrameEdgeSurfaceResult {
    cube.updateMatrixWorld(true);
    return AutoMovieRenderInspectionCamera.measureFrameEdgeSurface({
      meshes: [cube],
      sides: planes.slice(0, 4),
      near: planes[5]!,
      projection,
      triangleBudget,
    });
  }
  const cube: THREE.Mesh = new THREE.Mesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshBasicMaterial(),
  );
  const clear = measure(cube, 1000);
  TestValidator.equals(
    "clear",
    clear.success && clear.type === "clear" ? clear.triangles : null,
    12,
  );
  cube.position.x = 5;
  const cut = measure(cube, 1000);
  TestValidator.predicate(
    "cut",
    cut.success &&
      cut.type === "cut" &&
      cut.fraction !== undefined &&
      cut.fraction > 0 &&
      cut.fraction < 1,
  );
  const over = measure(cube, 0);
  TestValidator.equals(
    "over budget",
    over.success ? null : over.type,
    "over-budget",
  );

  cube.position.x = 0;
  const seen: Set<number> = new Set();
  const readVertex: THREE.Mesh["getVertexPosition"] =
    cube.getVertexPosition.bind(cube);
  cube.getVertexPosition = (index: number, target: THREE.Vector3) => {
    const point: THREE.Vector3 = readVertex(index, target);
    if (seen.has(index)) point.x += 7;
    seen.add(index);
    return point;
  };
  const live = measure(cube, 1000);
  TestValidator.equals(
    "custom repeated corners cross the edge",
    live.success && live.type === "cut" ? live.triangles : null,
    12,
  );
}

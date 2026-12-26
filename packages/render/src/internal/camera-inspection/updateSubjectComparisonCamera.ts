import * as THREE from "three";

import type { IAutoMovieRenderUpdateComparisonCameraProps } from "../../scene/camera/IAutoMovieRenderUpdateComparisonCameraProps";
import { MATRIX_ELEMENT_LIMIT } from "../scene-assembly/MATRIX_ELEMENT_LIMIT";
import { updateWorldPlacement } from "../scene-assembly/updateWorldPlacement";

/**
 * Set a parallel camera to the frame a perspective camera has at its target.
 *
 * The pose is the source's world pose, so it may hang from anything, under any
 * scale. The frame is read back from its projection, so a shifted lens or a view
 * window is kept.
 *
 * @reference [Pharr, Jakob and Humphreys, Physically Based Rendering, 4th ed.,
 *   section 5.2](https://pbr-book.org/4ed/Cameras_and_Film/Projective_Camera_Models).
 *   Unproject opposite normalized corners at near depth (-1 in WebGL) and
 *   scale both rays to the target distance in metres. Matching that rectangle
 *   costs one ancestor walk and a fixed number of matrix operations, independent
 *   of the raster. MATRIX_ELEMENT_LIMIT bounds the four-factor products of
 *   the determinant in binary64.
 *
 * @throws When the source sees nothing, when the target does not lie before it,
 *   when the comparison camera hangs from a parent and when a matrix leaves the
 *   range these operations have.
 */
export function updateSubjectComparisonCamera(
  input: IAutoMovieRenderUpdateComparisonCameraProps,
): void {
  const source: THREE.PerspectiveCamera = input.perspective;
  const comparison: THREE.OrthographicCamera = input.comparison;
  if (comparison.parent !== null)
    throw new Error("The comparison camera hangs from a parent");
  if (input.halfSeparation <= 0)
    throw new Error(
      `The half separation ${input.halfSeparation} is not a positive number of metres`,
    );
  updateWorldPlacement(source);
  source.updateProjectionMatrix();
  const { view } = source;
  if (
    source.fov <= 0 ||
    source.fov >= 180 ||
    source.near <= 0 ||
    source.far <= source.near ||
    // The projection divides by these, and by the size of the window.
    source.zoom === 0 ||
    source.aspect === 0 ||
    (view?.enabled &&
      [view.fullWidth, view.fullHeight, view.width, view.height].includes(0)) ||
    source.projectionMatrix.determinant() === 0 ||
    source.matrixWorld.determinant() === 0
  )
    throw new Error("The perspective camera of a comparison sees nothing");

  // The axes of the view without the scale and shear its parents may have.
  const eye: THREE.Vector3 = new THREE.Vector3().setFromMatrixPosition(
    source.matrixWorld,
  );
  const back: THREE.Vector3 = new THREE.Vector3()
    .setFromMatrixColumn(source.matrixWorld, 2)
    .normalize();
  const right: THREE.Vector3 = new THREE.Vector3()
    .setFromMatrixColumn(source.matrixWorld, 1)
    .cross(back)
    .normalize();
  const up: THREE.Vector3 = back.clone().cross(right);
  const depth: number = eye.clone().sub(input.target).dot(back);
  if (depth <= 0)
    throw new Error("The target of a comparison does not lie before the camera");

  // A corner of the picture on the plane through the target.
  function corner(x: number, y: number): THREE.Vector3 {
    const point: THREE.Vector3 = new THREE.Vector3(x, y, -1).applyMatrix4(
      source.projectionMatrixInverse,
    );
    return point.multiplyScalar(-depth / point.z);
  }
  const low: THREE.Vector3 = corner(-1, -1);
  const high: THREE.Vector3 = corner(1, 1);
  comparison.left = low.x;
  comparison.right = high.x;
  comparison.bottom = low.y;
  comparison.top = high.y;
  comparison.near = source.near;
  comparison.far = source.far;
  comparison.zoom = 1;
  if (comparison.view?.enabled) comparison.clearViewOffset();
  comparison.matrixAutoUpdate = true;
  comparison.position.copy(eye);
  comparison.quaternion.setFromRotationMatrix(
    new THREE.Matrix4().makeBasis(right, up, back),
  );
  comparison.scale.set(1, 1, 1);
  comparison.updateMatrixWorld(true);
  comparison.updateProjectionMatrix();
  // A projection or inverse past the matrix element limit, or a collapsed one, names no chart.
  if (
    [
      ...comparison.projectionMatrix.elements,
      ...comparison.projectionMatrixInverse.elements,
    ].some(
      (value: number): boolean =>
        Math.abs(value) > MATRIX_ELEMENT_LIMIT,
    ) ||
    comparison.projectionMatrix.determinant() === 0
  )
    throw new Error("Comparison projection exceeds native chart limits");
  input.offset.copy(right).multiplyScalar(input.halfSeparation);
}

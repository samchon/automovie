import { AutoMovieGeometryMath } from "@automovie/geometry";
import * as THREE from "three";

import type { AutoMovieRenderSceneLayout } from "../../scene/assembly/AutoMovieRenderSceneLayout";
import { MATRIX_ELEMENT_LIMIT } from "./MATRIX_ELEMENT_LIMIT";
import { placeMetricView } from "./placeMetricView";
import { setMetricFrustum } from "./setMetricFrustum";

/**
 * Construct a native camera for a metric pixel chart.
 *
 * Pixel centres use column+0.5,row+0.5. The pitch gives metres per pixel and
 * the principal point is in pixel-edge coordinates. A side view names an
 * azimuth `a`: image U projects cos(a) X + sin(a) Z, image V negative Y, both
 * through the origin, and its distance and near/far only select what depth is
 * drawn. A free view names a direction, a centre and the box of the scene. No
 * image distortion, pose estimation or resizing is performed. Native projection
 * and inverse matrices must remain finite and nonsingular at the supplied
 * gauge.
 */
export function createMetricOrthographicCamera(
  input:
    | AutoMovieRenderSceneLayout.ICreateMetricOrthographicCameraProps
    | AutoMovieRenderSceneLayout.IMetricViewProps,
): THREE.OrthographicCamera {
  const side: boolean = "azimuthRadians" in input;
  if (
    input.width < 1 ||
    input.height < 1 ||
    input.pixelPitchMeters <= 0 ||
    ("azimuthRadians" in input &&
      (input.distanceMeters <= 0 ||
        input.nearMeters <= 0 ||
        input.farMeters <= input.nearMeters))
  )
    throw new Error(
      side
        ? "A horizontal metric pixel chart and positive ordered depth limits are required"
        : "A metric pixel chart needs a positive size and pitch",
    );
  const camera: THREE.OrthographicCamera = new THREE.OrthographicCamera();
  setMetricFrustum(
    camera,
    input.width,
    input.height,
    input.pixelPitchMeters,
    input.principalPointPx,
  );
  const { left, right, top, bottom }: THREE.OrthographicCamera = camera;
  // The infinity tests detect overflow of this code's own pitch products.
  if (
    Math.abs(left) === Infinity ||
    Math.abs(right) === Infinity ||
    Math.abs(top) === Infinity ||
    Math.abs(bottom) === Infinity ||
    left >= right ||
    bottom >= top
  )
    throw new Error(
      "Metric orthographic frustum exceeds representable chart limits",
    );
  if ("azimuthRadians" in input) {
    camera.near = input.nearMeters;
    camera.far = input.farMeters;
    camera.position.set(
      -AutoMovieGeometryMath.sin(input.azimuthRadians) * input.distanceMeters,
      0,
      AutoMovieGeometryMath.cos(input.azimuthRadians) * input.distanceMeters,
    );
    camera.up.set(0, 1, 0);
    camera.rotation.y = -input.azimuthRadians;
  } else placeMetricView(camera, input);
  camera.updateMatrixWorld(true);
  camera.updateProjectionMatrix();
  if (
    [
      ...camera.projectionMatrix.elements,
      ...camera.matrixWorld.elements,
      ...camera.matrixWorldInverse.elements,
      ...camera.projectionMatrixInverse.elements,
    ].some(
      (value: number): boolean =>
        Math.abs(value) > MATRIX_ELEMENT_LIMIT,
    ) ||
    camera.projectionMatrix.determinant() === 0
  )
    throw new Error(
      "Metric orthographic native projection or inverse exceeds the matrix element limit or is singular",
    );
  return camera;
}

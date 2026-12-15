import type { IAutoMovieInspectionCamera } from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderInspectionCamera } from "../../scene/inspection/AutoMovieRenderInspectionCamera";

/** Use the applied camera matrices so window offsets and zoom survive the summary. */
export function observedProjection(
  camera: THREE.PerspectiveCamera | THREE.OrthographicCamera,
  {
    width,
    height,
  }: Pick<
    AutoMovieRenderInspectionCamera.IResolveViewProps,
    "width" | "height"
  >,
): IAutoMovieInspectionCamera.IProjectionIdentity | undefined {
  // A singular matrix projects distinct points onto one, so it names no
  // exact projection to compare against.
  const matrices: readonly THREE.Matrix4[] = [
    camera.matrixWorldInverse,
    camera.projectionMatrix,
  ];
  if (
    matrices.some(
      (matrix: THREE.Matrix4): boolean => matrix.determinant() === 0,
    )
  )
    return undefined;
  return {
    width,
    height,
    worldToView: [...camera.matrixWorldInverse.elements],
    viewToClip: [...camera.projectionMatrix.elements],
    layers: camera.layers.mask,
  };
}

import type { IAutoMovieFormationLodInput } from "@automovie/interface";
import * as THREE from "three";

/**
 * Read a camera once, then measure how tall in pixels each population member
 * looks, the reading `selectFormationLod` takes.
 *
 * The projection matrix alone states the size, so a parallel camera, a zoom and
 * a delivery crop are read as a plain perspective is.
 *
 * @returns A reader of a sphere's world centre and radius, metres.
 */
export function preparePopulationView(
  camera: THREE.PerspectiveCamera | THREE.OrthographicCamera,
  viewportHeight: number,
): (
  center: THREE.Vector3,
  radius: number,
) => Pick<IAutoMovieFormationLodInput, "projectedPixels"> {
  camera.updateProjectionMatrix();
  const { elements }: THREE.Matrix4 = camera.projectionMatrix;
  // The fourth row divides by the depth in a perspective only.
  const perspective: boolean = elements[11] !== 0;
  // Pixels of one metre, at one metre of depth in a perspective.
  const scale: number = (elements[5]! * viewportHeight) / 2;
  const local: THREE.Vector3 = new THREE.Vector3();
  return (center, radius) => {
    const depth: number = perspective
      ? Math.max(
          0.001,
          -local.copy(center).applyMatrix4(camera.matrixWorldInverse).z,
        )
      : 1;
    return { projectedPixels: (2 * radius * scale) / depth };
  };
}

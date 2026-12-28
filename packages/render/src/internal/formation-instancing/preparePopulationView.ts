import type { IAutoMovieFormationLodInput } from "@automovie/interface";
import * as THREE from "three";

/**
 * Read a camera once, then measure how tall in pixels each population member
 * looks, the reading `selectFormationLod` takes.
 *
 * The projection matrix alone states the size, so a parallel camera, a zoom and
 * a delivery crop are read as a plain perspective is.
 *
 * @returns A reader of a sphere's world centre and radius, metres. A group that
 *   shares one level gives the centre of all and how far its members spread from it,
 *   and is measured where a member may stand nearest, so none is drawn too coarse.
 */
export function preparePopulationView(
  camera: THREE.PerspectiveCamera | THREE.OrthographicCamera,
  viewportHeight: number,
): {
  (
    center: THREE.Vector3,
    radius: number,
    spread?: number,
  ): Pick<IAutoMovieFormationLodInput, "projectedPixels">;
  readonly at: (
    center: THREE.Vector3,
    spread?: number,
  ) => (radius: number) => Pick<IAutoMovieFormationLodInput, "projectedPixels">;
} {
  // Read `camera.projectionMatrix` without mutating it so custom cropped or
  // off-axis projections remain exact.
  const { elements }: THREE.Matrix4 = camera.projectionMatrix;
  // The fourth row divides by the depth in a perspective only.
  const perspective: boolean = elements[11] !== 0;
  // Pixels of one metre, at one metre of depth in a perspective.
  const scale: number = (elements[5]! * viewportHeight) / 2;
  const local: THREE.Vector3 = new THREE.Vector3();
  const at = (
    center: THREE.Vector3,
    spread: number = 0,
  ): ((radius: number) => Pick<IAutoMovieFormationLodInput, "projectedPixels">) => {
    const depth: number = perspective
      ? Math.max(
          camera.near,
          -local.copy(center).applyMatrix4(camera.matrixWorldInverse).z - spread,
        )
      : 1;
    return (radius: number): Pick<IAutoMovieFormationLodInput, "projectedPixels"> => ({
      projectedPixels: (2 * radius * scale) / depth,
    });
  };
  return Object.assign(
    (
      center: THREE.Vector3,
      radius: number,
      spread: number = 0,
    ): Pick<IAutoMovieFormationLodInput, "projectedPixels"> =>
      at(center, spread)(radius),
    { at },
  );
}

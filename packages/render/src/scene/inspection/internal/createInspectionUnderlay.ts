import type { IAutoMovieInspectionUnderlay } from "@automovie/interface";
import * as THREE from "three";

/*
 * Build the plane that lays a reference image on the stage floor.
 *
 * Three's plane lies in its xy plane with texture v rising along +y; turned a
 * quarter about x it lies in the floor with v rising toward -z. So, seen from
 * above with x to the right and z down, the image's left and top edges land at
 * the underlay's `min` and its right and bottom edges at its `max`, at the
 * floor height. The plane is unlit, drawn from both sides and without depth
 * writes, and a polygon offset draws it over coplanar floor geometry; it is
 * still hidden by anything standing on the floor.
 *
 * `dispose` releases the plane's geometry and material, never the subject's
 * texture.
 */
export function createInspectionUnderlay(
  underlay: IAutoMovieInspectionUnderlay,
  texture: THREE.Texture,
): createInspectionUnderlay.IResult {
  const geometry: THREE.PlaneGeometry = new THREE.PlaneGeometry(
    underlay.max.x - underlay.min.x,
    underlay.max.z - underlay.min.z,
  );
  geometry.rotateX(-Math.PI / 2);
  const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    opacity: underlay.opacity,
    depthWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -4,
    toneMapped: false,
    fog: false,
  });
  const mesh: THREE.Mesh = new THREE.Mesh(geometry, material);
  mesh.name = "underlay";
  mesh.position.set(
    (underlay.min.x + underlay.max.x) / 2,
    underlay.y,
    (underlay.min.z + underlay.max.z) / 2,
  );
  mesh.updateMatrixWorld();
  return {
    object: mesh,
    dispose: (): void => {
      geometry.dispose();
      material.dispose();
    },
  };
}

/*
 * Types of the underlay plane.
 */
export namespace createInspectionUnderlay {
  /*
   * The plane and the call that releases what it owns.
   */
  export interface IResult {
    /*
     * The plane, to add to the inspection's own group.
     */
    object: THREE.Mesh;

    /*
     * Release the plane's geometry and material.
     */
    dispose: () => void;
  }
}

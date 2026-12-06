import type * as THREE from "three";

/**
 * A graphic layer's mesh: one basic or Lambert material.
 */
export type ISurfaceGraphicMesh = THREE.Mesh<
  THREE.BufferGeometry,
  THREE.MeshBasicMaterial | THREE.MeshLambertMaterial
>;

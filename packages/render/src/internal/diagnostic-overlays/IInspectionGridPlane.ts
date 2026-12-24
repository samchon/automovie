import type * as THREE from "three";

/** The drawn floor grid and what releases it. */
export interface IInspectionGridPlane {
  /** The plane, in the scene root's frame. */
  object: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;

  /** Release the plane's geometry and material. */
  dispose: () => void;
}

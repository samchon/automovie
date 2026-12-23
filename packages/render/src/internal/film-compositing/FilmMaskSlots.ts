import type * as THREE from "three";

/** Concurrent mask bindings for one draw, numbered within each deformation and shader layout. */
export type FilmMaskSlots = Map<
  string,
  Map<THREE.Material, THREE.MeshNormalMaterial>
>;

import type { IAutoMovieMeshMorphTarget } from "@automovie/interface";
import type * as THREE from "three";

/**
 * Read the names and weights of the morph targets that follow the rig, as they were recorded on a
 * mesh when it was built, or `null` for one without a record. Other user data is not checked.
 */
export function morphTargetDriversOf(
  object: THREE.Object3D,
): readonly Pick<IAutoMovieMeshMorphTarget, "name" | "weight">[] | null {
  const drivers:
    | readonly Pick<IAutoMovieMeshMorphTarget, "name" | "weight">[]
    | undefined = object.userData.automovieMorphTargetDrivers;
  return drivers ?? null;
}

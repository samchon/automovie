import * as THREE from "three";

/** Resolve members by UUID for a restored record or a changed hierarchy. */
export function assemblyPartsByUuid(
  root: THREE.Object3D,
): ReadonlyMap<string, THREE.Object3D> {
  const byUuid: Map<string, THREE.Object3D> = new Map();
  root.traverse((object: THREE.Object3D): void => {
    byUuid.set(object.uuid, object);
  });
  return byUuid;
}

import * as THREE from "three";

import { updateWorldPlacement } from "../scene-assembly/updateWorldPlacement";

/** World place of an aimed light and the unit direction its light travels. */
export function readLightRay(
  light: THREE.DirectionalLight | THREE.SpotLight,
): { position: THREE.Vector3; direction: THREE.Vector3 } {
  // The target may hang from nothing, or from something that moved.
  updateWorldPlacement(light.target);
  const position: THREE.Vector3 = new THREE.Vector3().setFromMatrixPosition(
    light.matrixWorld,
  );
  return {
    position,
    direction: new THREE.Vector3()
      .setFromMatrixPosition(light.target.matrixWorld)
      .sub(position)
      .normalize(),
  };
}

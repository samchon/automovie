import * as THREE from "three";

/** World place of an aimed light and the unit direction its light travels. */
export function readLightRay(
  light: THREE.DirectionalLight | THREE.SpotLight,
): { position: THREE.Vector3; direction: THREE.Vector3 } {
  light.target.updateMatrixWorld();
  const position: THREE.Vector3 = new THREE.Vector3().setFromMatrixPosition(light.matrixWorld);
  return {
    position,
    direction: new THREE.Vector3()
      .setFromMatrixPosition(light.target.matrixWorld)
      .sub(position)
      .normalize(),
  };
}

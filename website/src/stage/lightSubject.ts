import * as THREE from "three";

/**
 * Light a scene that shows one subject: an even light from the sky and the
 * ground, and one from above the shoulder of a viewer in front. A subject is
 * lit alike wherever the site shows it.
 *
 * @param scene The scene.
 */
export function lightSubject(scene: THREE.Scene): void {
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8d8a83, 1.3));
  const key: THREE.DirectionalLight = new THREE.DirectionalLight(0xffffff, 1.4);
  key.position.set(2, 4, 3);
  scene.add(key);
}

import * as THREE from "three";
import { AutoMovieRenderSurfaceGraphicKey } from "../../scene/AutoMovieRenderSurfaceGraphicKey";

/**
 * Hide the visible graphic roots for a pass that omits surface graphics.
 *
 * The returned function restores those roots. Hidden roots and selected keys
 * retain their previous state.
 *
 * @param scene The scene containing the mounted graphics.
 * @returns The restore function for this pass.
 */
export function hideSurfaceGraphic(scene: THREE.Scene): () => void {
  const hidden: THREE.Object3D[] = [];
  scene.traverse((object: THREE.Object3D): void => {
    if (
      object.userData[AutoMovieRenderSurfaceGraphicKey] === true &&
      object.visible
    ) {
      object.visible = false;
      hidden.push(object);
    }
  });
  return (): void => {
    for (const object of hidden) object.visible = true;
  };
}

import * as THREE from "three";

/**
 * Remove image lighting and its background while a structural pass renders.
 *
 * Normal materials ignore the environment as a light source but would still
 * render its background. The other structural builders currently install a
 * black background themselves; central suspension makes that invariant belong
 * to the pass boundary instead of to each material implementation.
 */
export function suspendEnvironment(scene: THREE.Scene): () => void {
  const environment: THREE.Texture<unknown, THREE.TextureEventMap> | null =
    scene.environment;
  const background:
    | THREE.Color
    | THREE.Texture<unknown, THREE.TextureEventMap>
    | null = scene.background;
  scene.environment = null;
  scene.background = new THREE.Color(0x000000);
  return (): void => {
    scene.environment = environment;
    scene.background = background;
  };
}

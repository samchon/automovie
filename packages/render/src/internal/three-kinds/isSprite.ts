import type * as THREE from "three";

import "../scene-assembly/declareThreeTypeFlags";

/** Whether an object is a sprite. */
export function isSprite(object: THREE.Object3D): object is THREE.Sprite {
  return object.isSprite === true;
}

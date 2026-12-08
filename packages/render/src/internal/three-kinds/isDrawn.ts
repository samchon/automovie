import type * as THREE from "three";

import "../scene-assembly/declareThreeTypeFlags";
import { isLine } from "./isLine";
import { isMesh } from "./isMesh";
import { isPoints } from "./isPoints";
import { isSprite } from "./isSprite";

/**
 * Whether an object draws with materials: a mesh, line, point cloud or
 * sprite.
 */
export function isDrawn(
  object: THREE.Object3D,
): object is THREE.Mesh | THREE.Line | THREE.Points | THREE.Sprite {
  return (
    isMesh(object) || isLine(object) || isPoints(object) || isSprite(object)
  );
}

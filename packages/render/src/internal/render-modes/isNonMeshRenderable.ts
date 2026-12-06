import type * as THREE from "three";

import { isLine } from "../three-kinds/isLine";
import { isPoints } from "../three-kinds/isPoints";
import { isSprite } from "../three-kinds/isSprite";

/**
 * A renderable that is NOT a mesh: a line/grid/helper, points, or a sprite.
 */
export function isNonMeshRenderable(object: THREE.Object3D): boolean {
  return isLine(object) || isPoints(object) || isSprite(object);
}

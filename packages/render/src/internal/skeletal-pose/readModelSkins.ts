import type * as THREE from "three";

import type { IModelSkinDrawing } from "./IModelSkinDrawing";
import { MODEL_SKINS } from "./MODEL_SKINS";

/** Read the drawing of the skins that a mounted model has, or `null` when no skin of it changes with the pose. */
export function readModelSkins(
  object: THREE.Object3D & { readonly [MODEL_SKINS]?: IModelSkinDrawing },
): IModelSkinDrawing | null {
  return object[MODEL_SKINS] ?? null;
}

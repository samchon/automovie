import type * as THREE from "three";

import type { ISymbolTag } from "../scene-assembly/ISymbolTag";
import { createSymbolTag } from "../scene-assembly/createSymbolTag";

/** The instanced meshes that stand for meshes of the scene during a draw. */
export const REPEAT_BATCHES: ISymbolTag<THREE.Object3D> = createSymbolTag(
  "automovieRepeatBatches",
);

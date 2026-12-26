import type * as THREE from "three";

import type { ISymbolTag } from "../scene-assembly/ISymbolTag";
import { createSymbolTag } from "../scene-assembly/createSymbolTag";

/** The `object.onBeforeShadow` hooks that run draw bindings. */
export const DRAW_SHADOW_HOOKS: ISymbolTag<THREE.Object3D["onBeforeShadow"]> =
  createSymbolTag("automovieDrawShadowHooks");

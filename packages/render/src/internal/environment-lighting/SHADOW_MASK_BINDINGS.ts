import type * as THREE from "three";

import type { ISymbolTag } from "../scene-assembly/ISymbolTag";
import { createSymbolTag } from "../scene-assembly/createSymbolTag";

/** Track installed per-object hooks without serializing them with the mesh. */
export const SHADOW_MASK_BINDINGS: ISymbolTag<THREE.Mesh> =
  createSymbolTag("automovieShadowMaskBindings");

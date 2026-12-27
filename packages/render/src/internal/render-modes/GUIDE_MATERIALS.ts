import type * as THREE from "three";

import type { ISymbolSlot } from "../scene-assembly/ISymbolSlot";
import { createSymbolSlot } from "../scene-assembly/createSymbolSlot";

/** What lets go of the replacements that each pass left on a scene, by the id of the pass. */
export const GUIDE_MATERIALS: ISymbolSlot<THREE.Scene, Map<string, () => void>> =
  createSymbolSlot("guideMaterials");

import type * as THREE from "three";

import type { ISymbolSlot } from "../scene-assembly/ISymbolSlot";
import { createSymbolSlot } from "../scene-assembly/createSymbolSlot";

/** Only the last standalone picture of a scene can still own observations. */
export const DIRECT_DRAWINGS: ISymbolSlot<THREE.Object3D, { active: boolean }> =
  createSymbolSlot("directDrawing");

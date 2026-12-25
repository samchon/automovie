import type * as THREE from "three";

import type { ISymbolSlot } from "../scene-assembly/ISymbolSlot";
import { createSymbolSlot } from "../scene-assembly/createSymbolSlot";
import type { DrawBinding } from "./DrawBinding";

/**
 * Each material's draw bindings, kept outside `userData` so that a clone or a
 * JSON copy of the material never copies live uniforms.
 */
export const DRAW_BINDINGS: ISymbolSlot<THREE.Material, readonly DrawBinding[]> =
  createSymbolSlot("automovieDrawBindings");

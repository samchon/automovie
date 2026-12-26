import type * as THREE from "three";

import type { ISymbolSlot } from "../scene-assembly/ISymbolSlot";
import { createSymbolSlot } from "../scene-assembly/createSymbolSlot";
import type { IShaderBinding } from "./IShaderBinding";

/** Live bindings remain local to each material and appearance clone. */
export const SHADER_BINDINGS: ISymbolSlot<THREE.Material, IShaderBinding[]> =
  createSymbolSlot("automovieShaderBindings");

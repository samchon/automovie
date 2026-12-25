import type * as THREE from "three";

import type { ISymbolSlot } from "../scene-assembly/ISymbolSlot";
import { createSymbolSlot } from "../scene-assembly/createSymbolSlot";
import type { IAssemblyBinding } from "./IAssemblyBinding";

/** The binding belongs to the native root and stays out of its JSON record. */
export const ASSEMBLY_BINDINGS: ISymbolSlot<THREE.Object3D, IAssemblyBinding> =
  createSymbolSlot("automovieAssemblyBindings");

import * as THREE from "three";

import type { IAssemblyBinding } from "./IAssemblyBinding";

/** The binding belongs to the native root and stays out of its JSON record. */
export const ASSEMBLY_BINDINGS: WeakMap<THREE.Object3D, IAssemblyBinding> = new WeakMap();

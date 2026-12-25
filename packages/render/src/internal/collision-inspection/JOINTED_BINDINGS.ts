import type * as THREE from "three";

import type { ISymbolSlot } from "../scene-assembly/ISymbolSlot";
import { createSymbolSlot } from "../scene-assembly/createSymbolSlot";
import type { IJointedBinding } from "./IJointedBinding";

/** The jointed-body binding belongs to the native root and stays out of its JSON record. */
export const JOINTED_BINDINGS: ISymbolSlot<THREE.Object3D, IJointedBinding> =
  createSymbolSlot("automovieJointedBindings");

import type * as THREE from "three";

import type { ISymbolSlot } from "../scene-assembly/ISymbolSlot";
import { createSymbolSlot } from "../scene-assembly/createSymbolSlot";
import type { IShadowRole } from "./IShadowRole";

/**
 * The shadow role that a mesh's builder fixed. A mesh without one is a solid:
 * it casts and receives.
 */
export const SHADOW_ROLES: ISymbolSlot<THREE.Object3D, IShadowRole> =
  createSymbolSlot("automovieShadowRoles");

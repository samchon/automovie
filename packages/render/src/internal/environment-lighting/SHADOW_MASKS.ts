import type * as THREE from "three";

import type { ISymbolSlot } from "../scene-assembly/ISymbolSlot";
import { createSymbolSlot } from "../scene-assembly/createSymbolSlot";
import type { IShadowMask } from "./IShadowMask";

/** The coverage state of each live depth or distance material that has one. */
export const SHADOW_MASKS: ISymbolSlot<THREE.Material, IShadowMask> =
  createSymbolSlot("automovieShadowMasks");

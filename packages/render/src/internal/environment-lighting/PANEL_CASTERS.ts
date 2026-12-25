import type * as THREE from "three";

import type { ISymbolSlot } from "../scene-assembly/ISymbolSlot";
import { createSymbolSlot } from "../scene-assembly/createSymbolSlot";

/** The point light within each area light that casts its shadow. */
export const PANEL_CASTERS: ISymbolSlot<THREE.Object3D, THREE.PointLight> =
  createSymbolSlot("automoviePanelCasters");

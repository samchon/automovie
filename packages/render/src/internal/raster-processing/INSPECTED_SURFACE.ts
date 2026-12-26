import type * as THREE from "three";

import type { ISymbolSlot } from "../scene-assembly/ISymbolSlot";
import { createSymbolSlot } from "../scene-assembly/createSymbolSlot";
import type { IInspectedSurface } from "./IInspectedSurface";

/** The surface selected before a draw and the slot the draw installed. */
export const INSPECTED_SURFACE: ISymbolSlot<
  THREE.Object3D,
  IInspectedSurface
> = createSymbolSlot("automovieInspectedSurface");

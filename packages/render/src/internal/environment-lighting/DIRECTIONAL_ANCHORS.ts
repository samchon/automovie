import type * as THREE from "three";

import type { ISymbolSlot } from "../scene-assembly/ISymbolSlot";
import { createSymbolSlot } from "../scene-assembly/createSymbolSlot";
import type { IDirectionalAnchor } from "./IDirectionalAnchor";

/** Lights whose place in the world this package holds. */
export const DIRECTIONAL_ANCHORS: ISymbolSlot<
  THREE.DirectionalLight,
  IDirectionalAnchor
> = createSymbolSlot("automovieDirectionalAnchors");

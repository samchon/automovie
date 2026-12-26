import type * as THREE from "three";

import type { ISymbolSlot } from "../scene-assembly/ISymbolSlot";
import { createSymbolSlot } from "../scene-assembly/createSymbolSlot";

/**
 * The size of the source of each shadow that states one, as the shader reads it,
 * and the blur in texels of the filters that know no source.
 */
export const SHADOW_SOURCES: ISymbolSlot<
  THREE.LightShadow,
  { size: number; blur: number }
> = createSymbolSlot("automovieShadowSources");

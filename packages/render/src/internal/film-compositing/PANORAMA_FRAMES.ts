import type * as THREE from "three";

import type { ISymbolSlot } from "../scene-assembly/ISymbolSlot";
import { createSymbolSlot } from "../scene-assembly/createSymbolSlot";
import type { IPanoramaFrame } from "./IPanoramaFrame";

/** What each renderer that has drawn a panorama keeps for the next. */
export const PANORAMA_FRAMES: ISymbolSlot<
  Pick<THREE.WebGLRenderer, "render">,
  IPanoramaFrame
> = createSymbolSlot("automoviePanoramaFrames");

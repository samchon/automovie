import type * as THREE from "three";

import type { ISymbolSlot } from "../scene-assembly/ISymbolSlot";
import { createSymbolSlot } from "../scene-assembly/createSymbolSlot";
import type { ISubsurfaceStage } from "./ISubsurfaceStage";

/** The stage of each renderer that has drawn a scattering surface. */
export const SUBSURFACE_STAGES: ISymbolSlot<
  THREE.WebGLRenderer,
  ISubsurfaceStage
> = createSymbolSlot("automovieSubsurfaceStages");

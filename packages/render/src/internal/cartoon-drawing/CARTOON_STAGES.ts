import type * as THREE from "three";

import type { ISymbolSlot } from "../scene-assembly/ISymbolSlot";
import { createSymbolSlot } from "../scene-assembly/createSymbolSlot";
import type { ICartoonStage } from "./ICartoonStage";

/** The stage of each renderer that has drawn the lines of a cartoon. */
export const CARTOON_STAGES: ISymbolSlot<THREE.WebGLRenderer, ICartoonStage> =
  createSymbolSlot("automovieCartoonStages");

import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";
import type * as THREE from "three";

import type { ISymbolSlot } from "../scene-assembly/ISymbolSlot";
import { createSymbolSlot } from "../scene-assembly/createSymbolSlot";

/** The active outputs of one scene. A nested picture owns its own findings. */
export const DRAWING: ISymbolSlot<
  THREE.Scene, Map<string, IAutoMovieInspectionDiagnostics.IFinding>[]
> = createSymbolSlot("drawing");

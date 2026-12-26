import type { IAutoMovieRenderMaterialShaderPatch } from "../../scene/material/IAutoMovieRenderMaterialShaderPatch";
import type { ISymbolTag } from "../scene-assembly/ISymbolTag";
import { createSymbolTag } from "../scene-assembly/createSymbolTag";

/** Only the engine's cycle injection follows the CPU placement law. */
export const FORMATION_CYCLE_PATCHES: ISymbolTag<IAutoMovieRenderMaterialShaderPatch> =
  createSymbolTag("automovieFormationCyclePatches");

import type { IAutoMovieRenderMaterialShaderPatch } from "../../scene/material/IAutoMovieRenderMaterialShaderPatch";

/** Only the engine's cycle injection follows the CPU placement law. */
export const FORMATION_CYCLE_PATCHES: WeakSet<IAutoMovieRenderMaterialShaderPatch> = new WeakSet();

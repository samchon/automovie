import type { IAutoMovieRenderMaterialShaderPatch } from "../../scene/material/IAutoMovieRenderMaterialShaderPatch";
import type { ISymbolTag } from "../scene-assembly/ISymbolTag";
import { createSymbolTag } from "../scene-assembly/createSymbolTag";

/** A public shader key alone cannot identify a CPU-readable vertex program. */
export const READABLE_VERTEX_PATCHES: ISymbolTag<IAutoMovieRenderMaterialShaderPatch> =
  createSymbolTag("automovieReadableVertexPatches");

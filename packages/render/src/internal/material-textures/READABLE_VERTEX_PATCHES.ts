import type { IAutoMovieRenderMaterialShaderPatch } from "../../scene/IAutoMovieRenderMaterialShaderPatch";

/** A public shader key alone cannot identify a CPU-readable vertex program. */
export const READABLE_VERTEX_PATCHES: WeakSet<IAutoMovieRenderMaterialShaderPatch> =
  new WeakSet();

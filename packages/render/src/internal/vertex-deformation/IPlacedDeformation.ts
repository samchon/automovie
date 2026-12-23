import type { IAutoMovieRenderMaterialShaderPatch } from "../../scene/material/IAutoMovieRenderMaterialShaderPatch";
import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/material/IAutoMovieRenderMaterialShaderSource";
import type { IVertexDeformation } from "./IVertexDeformation";

/** A deformation of the rest vertex, before morph targets, skin and instance. */
export interface IPlacedDeformation extends IVertexDeformation {
  /** The one shader patch every material receives. */
  readonly patch: IAutoMovieRenderMaterialShaderPatch;

  /** The live cells every material reads. */
  readonly uniforms: IAutoMovieRenderMaterialShaderSource["uniforms"];
}

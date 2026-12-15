import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/material/IAutoMovieRenderMaterialShaderSource";

/**
 * One detail-normal shader edit and its program-cache contribution.
 */
export interface IDetailNormalShaderPatch {
  /**
   * Stable program-cache contribution for this operation.
   */
  key: string;

  /**
   * Edits the shader source and attaches the captured detail uniforms.
   */
  apply: (
    shader: Pick<
      IAutoMovieRenderMaterialShaderSource,
      "vertexShader" | "fragmentShader" | "uniforms"
    >,
  ) => void;
}

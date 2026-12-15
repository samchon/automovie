import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/IAutoMovieRenderMaterialShaderSource";

/** Inputs for rebinding uniforms in a cached Three material program. */
export interface IShaderBinding {
  key: string;
  vertexShader: string;
  fragmentShader: string;
  uniforms: WeakRef<IAutoMovieRenderMaterialShaderSource["uniforms"]>;
}

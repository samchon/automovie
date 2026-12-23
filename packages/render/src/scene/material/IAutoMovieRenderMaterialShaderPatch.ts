import type { IAutoMovieRenderMaterialShaderSource } from "./IAutoMovieRenderMaterialShaderSource";

/**
 * One named change to a material's compiled shader. Each operation reads and
 * edits only the program's shader source and uniforms, so three's complete
 * program parameters and a caller's bare source both serve.
 */
export interface IAutoMovieRenderMaterialShaderPatch {
  /** Part of the cache key that distinguishes patched and plain programs. */
  key: string;

  /**
   * Change this token when the source or defines change under the same key.
   * Keep it stable for uniform updates. Omission and an empty token differ.
   */
  revision?: string;

  /**
   * The uniform cells `apply` binds. State them when one holds a texture, so
   * the texture report finds it before the program is compiled.
   */
  uniforms?: IAutoMovieRenderMaterialShaderSource["uniforms"];

  /**
   * Edits the program's source and uniforms in registration order.
   * `AutoMovieRenderMaterial.editShader` puts code at a named place. A thrown
   * error stops subsequent operations without rolling back prior edits.
   */
  apply: (shader: IAutoMovieRenderMaterialShaderSource) => void;
}

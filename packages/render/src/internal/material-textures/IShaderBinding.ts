import type * as THREE from "three";

import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/material/IAutoMovieRenderMaterialShaderSource";

/** Three stores one current uniform table per renderer and material. */
export interface IShaderBinding {
  renderer: WeakRef<THREE.WebGLRenderer>;
  vertexShader: string;
  fragmentShader: string;
  uniforms: WeakRef<IAutoMovieRenderMaterialShaderSource["uniforms"]>;
  added: string[];
}

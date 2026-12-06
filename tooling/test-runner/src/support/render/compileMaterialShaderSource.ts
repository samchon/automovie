import {
  AutoMovieRenderMaterial,
  type IAutoMovieRenderMaterialShaderSource,
} from "@automovie/render";
import * as THREE from "three";

import { readMaterialShaderPatches } from "../../../../../packages/render/src/internal/material-textures/readMaterialShaderPatches";

/**
 * The shader source a material will compile: the patches registered on it, run
 * in order on a copy of a base program, three's physical one by default.
 */
export function compileMaterialShaderSource(
  material: THREE.Material | readonly THREE.Material[],
  base: Pick<
    IAutoMovieRenderMaterialShaderSource,
    "vertexShader" | "fragmentShader"
  > = THREE.ShaderLib.physical,
): IAutoMovieRenderMaterialShaderSource {
  const shader: IAutoMovieRenderMaterialShaderSource = {
    vertexShader: base.vertexShader,
    fragmentShader: base.fragmentShader,
    uniforms: {},
  };
  for (const one of [material].flat())
    AutoMovieRenderMaterial.applyShaderPatches(
      readMaterialShaderPatches(one),
      shader,
    );
  return shader;
}

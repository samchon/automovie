import type * as THREE from "three";

import type { IAutoMovieRenderMaterialShaderPatch } from "../../scene/material/IAutoMovieRenderMaterialShaderPatch";
import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/material/IAutoMovieRenderMaterialShaderSource";
import { addRenderShaderPatch } from "../material-textures/addRenderShaderPatch";
import type { ICreatePlacedDeformationProps } from "./ICreatePlacedDeformationProps";
import type { IPlacedDeformation } from "./IPlacedDeformation";

/**
 * Make a deformation of the rest vertex from its GLSL.
 *
 * The declarations go just before `main`, after every declaration of three.js,
 * so they may call the batching functions as well as read the instance matrix.
 *
 * @reference Godot Engine, scene_forward_clustered.glsl, one user vertex function compiled into the colour and depth variants; https://github.com/godotengine/godot
 */
export function createPlacedDeformation(
  props: ICreatePlacedDeformationProps,
): IPlacedDeformation {
  const patch: IAutoMovieRenderMaterialShaderPatch = {
    key: props.key,
    uniforms: props.uniforms,
    apply: (shader: IAutoMovieRenderMaterialShaderSource): void => {
      Object.assign(shader.uniforms, props.uniforms);
      if (!MAIN.test(shader.vertexShader))
        throw new Error(
          `Vertex deformation "${props.key}" found no main function in the vertex program`,
        );
      shader.vertexShader = shader.vertexShader
        .replace(
          MAIN,
          (): string => `${props.declarations}\nvoid main() {\n${props.prepare}`,
        )
        .replace(
          "#include <beginnormal_vertex>",
          (): string => `#include <beginnormal_vertex>\n${props.normal}`,
        )
        .replace(
          "#include <begin_vertex>",
          (): string => `#include <begin_vertex>\n${props.position}`,
        );
    },
  };
  return {
    patch,
    uniforms: props.uniforms,
    bounded: props.bounded,
    install: (material: THREE.Material): void =>
      addRenderShaderPatch(material, patch),
  };
}

const MAIN: RegExp = /void\s+main\s*\(\s*\)\s*\{/u;

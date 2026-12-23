import type * as THREE from "three";

import type { IAutoMovieRenderMaterialShaderPatch } from "../../scene/material/IAutoMovieRenderMaterialShaderPatch";
import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/material/IAutoMovieRenderMaterialShaderSource";
import { addRenderShaderPatch } from "../material-textures/addRenderShaderPatch";
import { editShader } from "../shader-program/editShader";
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
      shader.vertexShader = editShader(shader.vertexShader, [
        { place: "main", before: props.declarations, after: props.prepare },
        // Points and lines have no normal.
        { place: "beginnormal_vertex", after: props.normal, optional: true },
        { place: "begin_vertex", after: props.position },
      ]);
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

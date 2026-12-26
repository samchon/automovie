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
 * @reference [Godot](https://github.com/godotengine/godot): one user vertex function compiled into the colour and depth variants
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
    ...(props.kind === undefined ? {} : { kind: props.kind }),
    install: (material: THREE.Material): void =>
      addRenderShaderPatch(material, patch),
  };
}

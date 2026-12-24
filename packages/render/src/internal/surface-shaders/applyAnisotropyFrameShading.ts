import type * as THREE from "three";

import { addRenderShaderPatch } from "../material-textures/addRenderShaderPatch";
import { editShader } from "../shader-program/editShader";
import { ANISOTROPY_FRAME_GLSL } from "./ANISOTROPY_FRAME_GLSL";

/**
 * Turn an anisotropic highlight by the drawn surface's own texture directions.
 *
 * The directions come from the screen derivatives of the placed surface and its
 * first texture coordinates, so they follow skins, morphs, cloth and edits of
 * the shape alike, and a triangle without usable coordinates changes only its
 * own pixels, which take the plain highlight.
 *
 * A normal that leans away from the eye reflects no highlight to it. Three.js
 * divides by the slopes of the view there, which are nothing for a thin hair, and
 * draws white specks.
 */
export function applyAnisotropyFrameShading(material: THREE.Material): void {
  addRenderShaderPatch(material, {
    key: "automovie-anisotropy-frame",
    apply: (shader): void => {
      shader.fragmentShader = editShader(shader.fragmentShader, [
        { place: "lights_physical_fragment", after: ANISOTROPY_FRAME_GLSL },
        { place: "anisotropicVisibility", before: "V = dotNV > 0.0 ? V : 0.0;" },
      ]);
    },
  });
}

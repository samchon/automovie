import type * as THREE from "three";

import { addRenderShaderPatch } from "../material-textures/addRenderShaderPatch";
import { ANISOTROPY_FRAME_GLSL } from "./ANISOTROPY_FRAME_GLSL";

/**
 * Turn an anisotropic highlight by the drawn surface's own texture directions.
 *
 * The directions come from the screen derivatives of the placed surface and its
 * first texture coordinates, so they follow skins, morphs, cloth and edits of
 * the shape alike, and a triangle without usable coordinates changes only its
 * own pixels, which take the plain highlight.
 */
export function applyAnisotropyFrameShading(material: THREE.Material): void {
  addRenderShaderPatch(material, {
    key: "automovie-anisotropy-frame",
    apply: (shader): void => {
      const target: string = "#include <lights_physical_fragment>";
      if (!shader.fragmentShader.includes(target))
        throw new Error(
          "The physical lighting chunk is not where the anisotropy frame applies.",
        );
      shader.fragmentShader = shader.fragmentShader.replace(
        target,
        `${target}\n${ANISOTROPY_FRAME_GLSL}`,
      );
    },
  });
}

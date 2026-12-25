import * as THREE from "three";

import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/material/IAutoMovieRenderMaterialShaderSource";
import { addReadableVertexPatch } from "../material-textures/addReadableVertexPatch";
import { editShader } from "../shader-program/editShader";

/**
 * The beauty material of matter that gives light and takes none. Its colour is
 * its linear radiance in the units that the renderer's photometric lights
 * produce, and the caller writes it.
 *
 * A surface shows its radiance from every side. Thin matter that glows all the
 * way through shows it by the way of the sight line through it. Through a round
 * body that way is its diameter times `|n · v|`, the cosine between the normal
 * and the sight line. The line crosses a closed mesh twice, so each face adds
 * half, over what lies behind it and without hiding it.
 */
export function createGlowMaterial(
  translucent: boolean,
): THREE.MeshBasicMaterial {
  if (!translucent)
    return new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial({
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  addReadableVertexPatch(material, {
    key: "automovie-glow-through",
    apply: (shader: IAutoMovieRenderMaterialShaderSource): void => {
      shader.vertexShader = editShader(shader.vertexShader, [
        { place: "common", after: "varying vec3 vGlowNormal;\nvarying vec3 vGlowView;" },
        {
          place: "project_vertex",
          after: "vGlowNormal = normalize( normalMatrix * normal );\nvGlowView = isOrthographic ? vec3( 0.0, 0.0, 1.0 ) : -mvPosition.xyz;",
        },
      ]);
      shader.fragmentShader = editShader(shader.fragmentShader, [
        { place: "common", after: "varying vec3 vGlowNormal;\nvarying vec3 vGlowView;" },
        {
          place: "opaque_fragment",
          before: "outgoingLight *= 0.5 * abs( dot( normalize( vGlowNormal ), normalize( vGlowView ) ) );",
        },
      ]);
    },
  });
  return material;
}

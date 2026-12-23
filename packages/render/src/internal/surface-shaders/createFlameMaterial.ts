import * as THREE from "three";

import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/material/IAutoMovieRenderMaterialShaderSource";
import { addReadableVertexPatch } from "../material-textures/addReadableVertexPatch";
import { editShader } from "../shader-program/editShader";
import type { IFlameColor } from "./IFlameColor";

/**
 * The beauty material of a flame: unlit, emissive, additive and soft at its
 * silhouette.
 *
 * The colour is the flame's linear chromaticity times its luminance in cd/m²,
 * the radiance units the renderer's photometric lights produce, as a surface
 * graphic's emissive white is. It blends additively, writes no depth and is
 * drawn on both faces, so the flame glows over what lies behind it without
 * hiding it. A shader patch scales the outgoing light by `|n · v|^1.5`, the
 * cosine between the surface normal and the view direction, so the edge seen
 * side-on fades and the flame reads as a soft volume rather than a hard shell;
 * the exponent is a provisional look choice. Guide passes replace this material
 * with their own, so the flame's shape, not this glow, is what they draw.
 */
export function createFlameMaterial(
  color: IFlameColor,
  luminance: number,
): THREE.MeshBasicMaterial {
  const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial({
    color: new THREE.Color(
      color.r * luminance,
      color.g * luminance,
      color.b * luminance,
    ),
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  addReadableVertexPatch(material, {
    key: "automovie-flame-edge",
    apply: (shader: IAutoMovieRenderMaterialShaderSource): void => {
      shader.vertexShader = editShader(shader.vertexShader, [
        { place: "common", after: "varying vec3 vFlameNormal;\nvarying vec3 vFlameView;" },
        {
          place: "project_vertex",
          after: "vFlameNormal = normalize( normalMatrix * normal );\nvFlameView = -mvPosition.xyz;",
        },
      ]);
      shader.fragmentShader = editShader(shader.fragmentShader, [
        { place: "common", after: "varying vec3 vFlameNormal;\nvarying vec3 vFlameView;" },
        {
          place: "opaque_fragment",
          before: "outgoingLight *= pow( abs( dot( normalize( vFlameNormal ), normalize( vFlameView ) ) ), 1.5 );",
        },
      ]);
    },
  });
  return material;
}

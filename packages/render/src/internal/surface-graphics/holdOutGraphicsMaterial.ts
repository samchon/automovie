import { AutoMovieGeometryMath } from "@automovie/geometry";
import * as THREE from "three";

import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/material/IAutoMovieRenderMaterialShaderSource";
import type { IBaseColorSource } from "../material-textures/IBaseColorSource";
import { addRenderShaderPatch } from "../material-textures/addRenderShaderPatch";
import { editShader } from "../shader-program/editShader";
import { isMeshPhysicalMaterial } from "../three-kinds/isMeshPhysicalMaterial";

/**
 * The holdout of one material: what it lets through of the graphics behind it.
 *
 * Of the light behind a surface of opacity `a`, the share
 * `(1 - a) + a T c (1 - m) k` passes in each colour, with transmission `T`,
 * base colour `c`, metalness `m` and the share `k` a thick body leaves of that
 * colour. A material that passes some light takes a depth-free material that
 * multiplies the colour beneath it by that share and the coverage by its
 * largest channel, so the straight colour stays in range. Any other material
 * takes a depth-only one.
 *
 * The transmitted part is multiplied after the target's colour encoding, as
 * the stored graphics are encoded already; an encoding close to a power law
 * turns the product of two linear values into the product of their codes. The
 * reflection at the surface, about 4 percent on each side of common glass, is
 * left out, and transmission, metalness and thickness are read without their
 * textures.
 *
 * @reference glTF 2.0 extensions `KHR_materials_transmission` (transmitted
 *   light is tinted by the base colour) and `KHR_materials_volume`
 *   (`attenuationColor ^ (distance / attenuationDistance)`).
 */
export function holdOutGraphicsMaterial(
  original: THREE.Material,
): THREE.MeshBasicMaterial {
  const source: IBaseColorSource = original;
  const blended: boolean =
    original.transparent && original.blending === THREE.NormalBlending;
  const passed: THREE.Color = readTransmittedColor(original);
  if (
    (!blended || original.opacity >= 1) &&
    Math.max(passed.r, passed.g, passed.b) <= 0
  )
    return new THREE.MeshBasicMaterial({ colorWrite: false });
  const holdout: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial({
    color: passed,
    map: source.map ?? null,
    alphaMap: source.alphaMap ?? null,
    vertexColors: original.vertexColors,
    transparent: true,
    opacity: original.opacity,
    depthWrite: false,
    side: original.side,
    fog: false,
    toneMapped: false,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.ZeroFactor,
    blendDst: THREE.SrcColorFactor,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.SrcAlphaFactor,
  });
  // An opaque body's alpha channel hides nothing in the beauty pass either.
  const opacity: string = blended ? "diffuseColor.a" : "1.0";
  addRenderShaderPatch(holdout, {
    key: `automovie-graphics-holdout-${blended ? "blended" : "opaque"}`,
    apply: (shader: IAutoMovieRenderMaterialShaderSource): void => {
      shader.fragmentShader = editShader(shader.fragmentShader, [{
        place: "colorspace_fragment",
        after: [
          `gl_FragColor.rgb = mix( vec3( 1.0 ), gl_FragColor.rgb, ${opacity} );`,
          "gl_FragColor.a = max( gl_FragColor.r, max( gl_FragColor.g, gl_FragColor.b ) );",
        ].join("\n"),
      }]);
    },
  });
  return holdout;
}

/** Share of the light behind that a body passes through itself, per colour. */
function readTransmittedColor(material: THREE.Material): THREE.Color {
  if (!isMeshPhysicalMaterial(material) || material.transmission <= 0)
    return new THREE.Color(0, 0, 0);
  const share: number = material.transmission * (1 - material.metalness);
  const depth: number = material.thickness / material.attenuationDistance;
  return new THREE.Color(
    share * material.color.r * AutoMovieGeometryMath.pow(material.attenuationColor.r, depth),
    share * material.color.g * AutoMovieGeometryMath.pow(material.attenuationColor.g, depth),
    share * material.color.b * AutoMovieGeometryMath.pow(material.attenuationColor.b, depth),
  );
}

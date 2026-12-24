import type { IAutoMovieMaterial } from "@automovie/interface";
import * as THREE from "three";

import { addRenderShaderPatch } from "../material-textures/addRenderShaderPatch";
import { editShader } from "../shader-program/editShader";
import { FIBRE_GLSL } from "./FIBRE_GLSL";

/**
 * Answer the lamps as a layer of thin round fibres does.
 *
 * The material must already carry its anisotropy and the patch of its directions, for
 * the fibres run along that direction. The lobes of the fibre stand in place of the
 * stretched highlight of the lamps. The surroundings keep that highlight, stretched
 * across the fibres, but it does not rise at grazing angles, where a fibre still shows
 * a round side.
 *
 * The normal of the surface says where the layer ends: a lamp behind it reaches the
 * fibres only near the edge.
 */
export function applyFibreShading(
  material: THREE.MeshPhysicalMaterial,
  fibre: IAutoMovieMaterial.IFibre,
  index: number,
): void {
  const { absorption, spreadAlongDeg, spreadAroundDeg, tiltDeg }: IAutoMovieMaterial.IFibre = fibre;
  const uniforms: Record<string, THREE.IUniform> = {
    fibreAbsorption: { value: new THREE.Vector3(absorption.r, absorption.g, absorption.b) },
    fibreSpread: {
      value: new THREE.Vector2(THREE.MathUtils.degToRad(spreadAlongDeg), THREE.MathUtils.degToRad(spreadAroundDeg)),
    },
    fibreTilt: { value: THREE.MathUtils.degToRad(tiltDeg) },
    fibreIndex: { value: index },
  };
  addRenderShaderPatch(material, {
    key: "automovie-fibre",
    uniforms,
    apply: (shader): void => {
      Object.assign(shader.uniforms, uniforms);
      shader.fragmentShader = editShader(shader.fragmentShader, [
        { place: "lights_physical_pars_fragment", before: FIBRE_GLSL },
        {
          place: "lampHighlight",
          replace: `reflectedLight.directSpecular += directLight.color * fibreScatter( directLight.direction, geometryViewDir ) *
		( fibreShare * smoothstep( - 0.2, 0.4, dot( geometryNormal, directLight.direction ) ) );`,
        },
        {
          place: "lights_fragment_begin",
          before: `fibreAxis = normalize( material.anisotropyT );
fibreShare = material.specularF90;
material.specularF90 = max3( material.specularColor );
material.anisotropyT = material.anisotropyB;
material.anisotropyB = fibreAxis;`,
        },
      ]);
    },
  });
}

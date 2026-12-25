import type { IAutoMovieMaterial } from "@automovie/interface";
import * as THREE from "three";

import { addRenderShaderPatch } from "../material-textures/addRenderShaderPatch";
import { editShader } from "../shader-program/editShader";
import { FIBRE_GLSL } from "./FIBRE_GLSL";

/**
 * Answer the lamps as a mass of thin round fibres does.
 *
 * The material must already carry its anisotropy and the patch of its directions, for
 * the fibres run along that direction. What `fibreScatter` gives stands in place of the
 * highlight and of the diffuse light of every lamp, so that no lamp is counted twice. The
 * surroundings keep their highlight, stretched across the fibres, but it does not rise at
 * grazing angles, where a fibre still shows a round side.
 *
 * The strength of the reflection at a place is the share of the light that other fibres
 * leave it, and the strength of its direction is how far the fibres agree there.
 *
 * A blended layer of fibres whose outer side looks away lies on the far side of the mass.
 * It fades, or it would show through the near side as a second, reversed layer and stand
 * out around the outline.
 */
export function applyFibreShading(
  material: THREE.MeshPhysicalMaterial,
  { spreadAlongDeg, tiltDeg }: IAutoMovieMaterial.IFibre,
): void {
  const width: number = THREE.MathUtils.degToRad(spreadAlongDeg) / DEVIATION;
  const uniforms: Record<string, THREE.IUniform> = {
    fibreWidth: { value: width },
    fibreGloss: { value: THREE.MathUtils.clamp((MATT - width) / GLOSS, 0, 1) },
    fibreTilt: { value: THREE.MathUtils.degToRad(tiltDeg) },
    fibreFar: { value: 1 },
  };
  addRenderShaderPatch(material, {
    key: "automovie-fibre",
    uniforms,
    apply: (shader): void => {
      // Whether a surface is blended is settled only once all its fields are written.
      uniforms.fibreFar!.value = material.transparent ? FAR : 1;
      Object.assign(shader.uniforms, uniforms);
      shader.fragmentShader = editShader(shader.fragmentShader, [
        { place: "lights_physical_pars_fragment", before: FIBRE_GLSL },
        {
          place: "lampHighlight",
          replace: `reflectedLight.directSpecular += directLight.color * ( RECIPROCAL_PI *
		fibreScatter( material.diffuseColor, geometryNormal, geometryViewDir, directLight.direction ) );
	irradiance = vec3( 0.0 );`,
        },
        {
          place: "lights_fragment_begin",
          before: `fibreAxis = normalize( material.anisotropyT );
fibreReached = material.specularF90;
fibreAgreement = saturate( material.anisotropy / max( length( anisotropyVector ), EPSILON ) );
material.specularF90 = max3( material.specularColor );
material.anisotropyT = material.anisotropyB;
material.anisotropyB = fibreAxis;`,
        },
        {
          place: "aomap_fragment",
          after: `reflectedLight.indirectDiffuse *= fibreShelter( normal, normalize( vViewPosition ) );
diffuseColor.a *= fibreShown( normal, normalize( vViewPosition ) );`,
        },
      ]);
    },
  });
}

/**
 * Width of the glint of fibres without gloss and how much full gloss takes from it,
 * and what stays of a blended layer on the far side.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit) (MIT), src/hair-studio/locks/optics.js, `width`, and render-shaders.js, `weight`
 */
const MATT: number = 0.245;
const GLOSS: number = 0.095;
const FAR: number = 0.32;

/** Standard deviation of a lobe `exp2( - ( x / width )^2 )` over its width. */
const DEVIATION: number = Math.sqrt(1 / (2 * Math.LN2));

import * as THREE from "three";

import { patchThreeShaderChunks } from "../shader-program/patchThreeShaderChunks";
import { PANEL_OF_CASTER_GLSL } from "./PANEL_OF_CASTER_GLSL";

/**
 * Let the shaders of three.js darken an area light by its caster's shadow map.
 *
 * The light of the whole rectangle, which three.js integrates, is multiplied by
 * the share of it that is seen from the caster. The samples of a frame look from
 * different points of the panel (`withPanelSample`), and the soft filter reads the
 * disc around each that the sample stands for.
 *
 * Patched chunks are owned by `THREE_SHADER_PATCHES` and restored via
 * `restoreThreeShaderPatches`.
 *
 * @reference E. Heitz, S. Hill and M. McGuire, "Combining Analytic Direct Illumination and Stochastic Shadows", I3D 2018: unshadowed light times the visible share
 */
export function installPanelShadows(): void {
  const source: string = THREE.ShaderChunk.lights_fragment_begin;
  if (source.includes(MARK)) return;
  const [before, after, ...more]: string[] = source.split(DECLARED);
  if (after === undefined || more.length > 0 || after.split(TAKEN).length !== 2)
    throw new Error("three.js no longer sums its area lights where their shadows are added.");
  patchThreeShaderChunks([
    [
      "lights_fragment_begin",
      before! +
        DECLARED +
        READ +
        after.replace(
          TAKEN,
          `${TAKEN}\n#ifdef PANEL_SHADOWS\n\t\trectAreaLight.color *= panelOpen[ i ];\n#endif`,
        ),
    ],
  ]);
}

/** What marks a chunk that is already changed. */
const MARK: string = "panelOpen";

/**
 * The visible share of each area light, read before the lights are summed.
 *
 * A black point light that casts from a panel is its caster
 * (`addPanelCaster`).
 */
const READ: string = `
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0 && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
	#define PANEL_SHADOWS
	float panelOpen[ NUM_RECT_AREA_LIGHTS ];
	for ( int k = 0; k < NUM_RECT_AREA_LIGHTS; k ++ ) panelOpen[ k ] = 1.0;
	float panelShare;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		#ifdef SOFT_SHADOWS
		softNormal = cross( dFdx( vPointShadowCoord[ i ].xyz ), dFdy( vPointShadowCoord[ i ].xyz ) );
		#endif
		if ( receiveShadow && pointLights[ i ].color == vec3( 0.0 ) ) {
			panelShare = getPointShadow( pointShadowMap[ i ], pointLightShadows[ i ].shadowMapSize, pointLightShadows[ i ].shadowIntensity, pointLightShadows[ i ].shadowBias, pointLightShadows[ i ].shadowRadius, vPointShadowCoord[ i ], pointLightShadows[ i ].shadowCameraNear, pointLightShadows[ i ].shadowCameraFar );
			for ( int k = 0; k < NUM_RECT_AREA_LIGHTS; k ++ )
				if ( ${PANEL_OF_CASTER_GLSL} ) panelOpen[ k ] = panelShare;
		}
	}
	#pragma unroll_loop_end
	#endif
`;

/** Where the loop over the area lights begins, and where it takes one. */
const DECLARED: string = "RectAreaLight rectAreaLight;";
const TAKEN: string = "rectAreaLight = rectAreaLights[ i ];";

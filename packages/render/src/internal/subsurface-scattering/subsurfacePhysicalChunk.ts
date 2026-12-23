import { SUBSURFACE_SPREAD } from "./SUBSURFACE_SPREAD";
import { SUBSURFACE_TARGET } from "./SUBSURFACE_TARGET";
import { SUBSURFACE_TEXTURE_SIZE } from "./SUBSURFACE_TEXTURE_SIZE";

/**
 * Replace the supported physical direct-diffuse line with the current RGB table
 * lookup while preserving all other supplied chunk text. An absent target
 * refuses before returning source; only the first exact occurrence is
 * replaced.
 */
export function subsurfacePhysicalChunk(pars: string): string {
  if (!pars.includes(SUBSURFACE_TARGET))
    throw new Error(
      "The physical lighting chunk no longer has the direct diffuse line subsurface shading replaces.",
    );
  return (
    `#define SUBSURFACE_SPREAD ${SUBSURFACE_SPREAD}
uniform vec3 subsurfaceRadius;
uniform sampler2D subsurfaceTable;
float subsurfaceCurvature;
vec3 subsurfaceDiffuse( const in float dotNL ) {
	// Edges finer than the spread have no sphere to wrap the light around.
	// texel centres of the ${SUBSURFACE_TEXTURE_SIZE.cosines} x ${SUBSURFACE_TEXTURE_SIZE.blurs} table
	vec3 s = ( min( subsurfaceRadius * subsurfaceCurvature, vec3( SUBSURFACE_SPREAD ) ) / PI * ${SUBSURFACE_TEXTURE_SIZE.blurs - 1}.0 + 0.5 ) / ${SUBSURFACE_TEXTURE_SIZE.blurs}.0;
	float u = ( ( dotNL * 0.5 + 0.5 ) * ${SUBSURFACE_TEXTURE_SIZE.cosines - 1}.0 + 0.5 ) / ${SUBSURFACE_TEXTURE_SIZE.cosines}.0;
	return vec3(
		texture2D( subsurfaceTable, vec2( u, s.r ) ).r,
		texture2D( subsurfaceTable, vec2( u, s.g ) ).r,
		texture2D( subsurfaceTable, vec2( u, s.b ) ).r
	);
}
` +
    pars.replace(
      SUBSURFACE_TARGET,
      "reflectedLight.directDiffuse += directLight.color * subsurfaceDiffuse( dot( geometryNormal, directLight.direction ) ) * diffuseBRDF * ( 1.0 - F );",
    )
  );
}

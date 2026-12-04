import { AutoMovieRenderSubsurfaceTarget } from "../../scene/AutoMovieRenderSubsurfaceTarget";
import { SUBSURFACE_TEXTURE_SIZE } from "../../scene/subsurfaceShading/SUBSURFACE_TEXTURE_SIZE";

/*
 * Replace the supported physical direct-diffuse line with the current RGB table
 * lookup while preserving all other supplied chunk text. An absent target
 * refuses before returning source; only the first exact occurrence is
 * replaced.
 */
export function subsurfacePhysicalChunk(pars: string): string {
  if (!pars.includes(AutoMovieRenderSubsurfaceTarget))
    throw new Error(
      "The physical lighting chunk no longer has the direct diffuse line subsurface shading replaces.",
    );
  return (
    `uniform vec3 subsurfaceRadius;
uniform sampler2D subsurfaceTable;
float subsurfaceCurvature;
vec3 subsurfaceDiffuse( const in float dotNL ) {
	// texel centres of the ${SUBSURFACE_TEXTURE_SIZE.cosines} x ${SUBSURFACE_TEXTURE_SIZE.blurs} table
	vec3 s = ( clamp( subsurfaceRadius * subsurfaceCurvature / PI, 0.0, 1.0 ) * ${SUBSURFACE_TEXTURE_SIZE.blurs - 1}.0 + 0.5 ) / ${SUBSURFACE_TEXTURE_SIZE.blurs}.0;
	float u = ( ( dotNL * 0.5 + 0.5 ) * ${SUBSURFACE_TEXTURE_SIZE.cosines - 1}.0 + 0.5 ) / ${SUBSURFACE_TEXTURE_SIZE.cosines}.0;
	return vec3(
		texture2D( subsurfaceTable, vec2( u, s.r ) ).r,
		texture2D( subsurfaceTable, vec2( u, s.g ) ).r,
		texture2D( subsurfaceTable, vec2( u, s.b ) ).r
	);
}
` +
    pars.replace(
      AutoMovieRenderSubsurfaceTarget,
      "reflectedLight.directDiffuse += directLight.color * subsurfaceDiffuse( dot( geometryNormal, directLight.direction ) ) * diffuseBRDF * ( 1.0 - F );",
    )
  );
}

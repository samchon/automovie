import { editShader } from "../shader-program/editShader";

/**
 * Return the slopes that a normal map loses in its smaller levels to the
 * roughness.
 *
 * A pixel that covers many texels reads the mean of their normals. Its direction
 * keeps the mean slope, and its length `L` tells how far the normals lie apart:
 * normals spread by `s` radians about their mean, along each axis, have
 * `s² = (1 - L²) / (L (3 - L²))` (the estimate of a von Mises-Fisher
 * distribution by its mean length). Slopes of that variance widen the lobe of
 * GGX by `alpha² += 2 s²`, where alpha is the square of the roughness.
 *
 * Three numbers of a texel are each stored to half a step of 1 / 127.5, so a
 * normal of length 1 may read shorter by the square root of 3, over 255. Only
 * what is missing beyond that counts, or a polished surface would look rough. In
 * a texture seen larger than its texels the short normals lie between two
 * texels, which is the curve of the relief and no lost slope, so nothing counts
 * there.
 *
 * `slopeVariance` lives from the scale of the slopes to the normal. A patch that
 * scales the slopes or blends other normals in changes it under
 * `USE_SLOPE_VARIANCE`.
 */
export function slopeVarianceFragment(fragmentShader: string): string {
  return editShader(fragmentShader, [
    {
      place: "common",
      after: `#define USE_SLOPE_VARIANCE
float slopeVarianceOf( vec3 mean, vec2 texel ) {
	vec2 across = dFdx( texel );
	vec2 down = dFdy( texel );
	float level = 0.5 * log2( max( 1.0, max( dot( across, across ), dot( down, down ) ) ) );
	float kept = min( 1.0, length( mean ) + sqrt( 3.0 ) / 255.0 );
	return min( level, 1.0 ) * ( 1.0 - kept * kept ) / ( kept * ( 3.0 - kept * kept ) );
}`,
    },
    {
      place: "normalSlopes",
      before: "float slopeVariance = slopeVarianceOf( mapN, vNormalMapUv * vec2( textureSize( normalMap, 0 ) ) );",
      after: "slopeVariance *= 0.5 * dot( normalScale, normalScale );",
    },
    {
      place: "tangentNormal",
      before: `if ( slopeVariance > 0.0 )
	roughnessFactor = pow( min( 1.0, pow4( roughnessFactor ) + 2.0 * slopeVariance ), 0.25 );`,
    },
  ]);
}

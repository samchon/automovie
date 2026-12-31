/**
 * GLSL ES 3.00 forms of the engine's procedural lattice functions, behind an
 * include guard, for a fragment shader.
 *
 * An octave whose waves span fewer pixels than four fades towards its mean, and
 * is gone at two, the shortest wave that a grid of pixels carries. Finer ones
 * would flicker as the picture moves.
 */
export const PROCEDURAL_NOISE_GLSL: string = /* glsl */ `
#ifndef AUTOMOVIE_PROCEDURAL_NOISE
#define AUTOMOVIE_PROCEDURAL_NOISE
uvec3 autoMoviePcg3d( uvec3 v ) {
	v = v * 1664525u + 1013904223u;
	v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
	v ^= v >> 16u;
	v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
	return v;
}
uvec3 autoMovieProceduralKey( uint seed, uint salt ) {
	return autoMoviePcg3d( uvec3( seed, salt, 0x9E3779B9u ) );
}
uvec3 autoMovieProceduralCell( uvec3 key, ivec3 cell ) {
	return autoMoviePcg3d( uvec3( cell ) ^ key );
}
float autoMovieProceduralGrad( uvec3 key, ivec3 cell, vec3 offset ) {
	uint h = autoMovieProceduralCell( key, cell ).x & 15u;
	float a = h < 8u ? offset.x : offset.y;
	float b = h < 4u ? offset.y : ( h == 12u || h == 14u ? offset.x : offset.z );
	return ( ( h & 1u ) == 0u ? a : -a ) + ( ( h & 2u ) == 0u ? b : -b );
}
float autoMovieProceduralNoise( uint seed, uint salt, vec3 q ) {
	uvec3 key = autoMovieProceduralKey( seed, salt );
	vec3 base = floor( q );
	ivec3 c = ivec3( base );
	vec3 f = q - base;
	vec3 s = f * f * f * ( f * ( f * 6.0 - 15.0 ) + 10.0 );
	float x00 = mix( autoMovieProceduralGrad( key, c, f ), autoMovieProceduralGrad( key, c + ivec3( 1, 0, 0 ), f - vec3( 1.0, 0.0, 0.0 ) ), s.x );
	float x10 = mix( autoMovieProceduralGrad( key, c + ivec3( 0, 1, 0 ), f - vec3( 0.0, 1.0, 0.0 ) ), autoMovieProceduralGrad( key, c + ivec3( 1, 1, 0 ), f - vec3( 1.0, 1.0, 0.0 ) ), s.x );
	float x01 = mix( autoMovieProceduralGrad( key, c + ivec3( 0, 0, 1 ), f - vec3( 0.0, 0.0, 1.0 ) ), autoMovieProceduralGrad( key, c + ivec3( 1, 0, 1 ), f - vec3( 1.0, 0.0, 1.0 ) ), s.x );
	float x11 = mix( autoMovieProceduralGrad( key, c + ivec3( 0, 1, 1 ), f - vec3( 0.0, 1.0, 1.0 ) ), autoMovieProceduralGrad( key, c + ivec3( 1, 1, 1 ), f - vec3( 1.0, 1.0, 1.0 ) ), s.x );
	return clamp( mix( mix( x00, x10, s.y ), mix( x01, x11, s.y ), s.z ), -1.0, 1.0 );
}
float autoMovieProceduralFractal( uint seed, uint layer, int octaves, float lacunarity, float gain, vec3 q ) {
	float sum = 0.0;
	float total = 0.0;
	float frequency = 1.0;
	float amplitude = 1.0;
	float pixel = max( length( dFdx( q ) ), length( dFdy( q ) ) );
	for ( int octave = 0; octave < octaves; ++ octave ) {
		if ( octave != 0 ) {
			// Express both sums in units of the largest amplitude so far.
			if ( gain > 1.0 ) {
				sum /= gain;
				total /= gain;
			} else {
				amplitude *= gain;
				if ( amplitude == 0.0 ) break;
			}
			frequency *= lacunarity;
		}
		float footprint = pixel == 0.0 ? 0.0 : pixel * frequency;
		float seen = footprint <= 0.25 ? 1.0 : max( 0.0, 0.5 / footprint - 1.0 );
		if ( seen > 0.0 ) sum += seen * amplitude * autoMovieProceduralNoise( seed, layer + uint( octave ), q * frequency );
		// Unresolved octaves fade to their mean but retain their weight.
		total += amplitude;
	}
	return total == 0.0 ? 0.0 : sum / total;
}
vec2 autoMovieProceduralCells( uint seed, uint layer, vec3 q ) {
	uvec3 key = autoMovieProceduralKey( seed, layer );
	vec3 base = floor( q );
	ivec3 c = ivec3( base );
	float f1 = 1e30;
	float f2 = 1e30;
	for ( int i = -1; i <= 1; ++ i )
		for ( int j = -1; j <= 1; ++ j )
			for ( int k = -1; k <= 1; ++ k ) {
				ivec3 cell = c + ivec3( i, j, k );
				vec3 feature = vec3( cell ) + vec3( autoMovieProceduralCell( key, cell ) ) * ( 1.0 / 4294967296.0 );
				vec3 way = feature - q;
				float d = dot( way, way );
				if ( d < f1 ) { f2 = f1; f1 = d; }
				else if ( d < f2 ) f2 = d;
			}
	return sqrt( vec2( f1, f2 ) );
}
#endif
`;

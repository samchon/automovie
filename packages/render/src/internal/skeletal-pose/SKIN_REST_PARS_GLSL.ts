/**
 * Read a vertex's influences beyond the four attributes, added after the
 * skinning parameters. `automovieSkinRest(k)` gives the joint and the weight of
 * the k-th of `automovieSkinRestCount()` ones.
 */
export const SKIN_REST_PARS_GLSL: string = /* glsl */ `
#ifdef USE_SKINNING

	#define AUTOMOVIE_SKIN_REST
	attribute vec2 skinRest;
	uniform highp sampler2DArray automovieSkinRestPairs;

	int automovieSkinRestCount() {
		return int( skinRest.y );
	}

	vec2 automovieSkinRest( const in int k ) {
		int pair = int( skinRest.x ) + k;
		int texel = pair / 2;
		ivec3 size = textureSize( automovieSkinRestPairs, 0 );
		int row = texel / size.x;
		vec4 two = texelFetch( automovieSkinRestPairs, ivec3( texel % size.x, row % size.y, row / size.y ), 0 );
		return pair % 2 == 0 ? two.xy : two.zw;
	}

#endif
`;

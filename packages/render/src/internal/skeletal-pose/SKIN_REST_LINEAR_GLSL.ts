/**
 * Add the influences beyond the four attributes to a linear blend, after the
 * skinning base.
 *
 * three.js sums weight times matrix over its four. The first one takes the sum
 * of the others over its own weight, so every chunk of three.js that reads the
 * four matrices blends all influences. Its weight is the largest of the
 * vertex, so the division is safe.
 */
export const SKIN_REST_LINEAR_GLSL: string = /* glsl */ `
#if defined( USE_SKINNING ) && ! defined( AUTOMOVIE_DUAL_QUATERNION )

	for ( int k = 0; k < automovieSkinRestCount(); ++ k ) {
		vec2 influence = automovieSkinRest( k );
		boneMatX += getBoneMatrix( influence.x ) * ( influence.y / skinWeight.x );
	}

#endif
`;

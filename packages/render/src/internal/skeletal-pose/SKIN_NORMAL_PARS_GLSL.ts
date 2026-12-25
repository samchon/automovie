/**
 * What the normal of a skin reads, added after the skinning parameters.
 * `automovieSkinSlope(k)` gives the slope of one joint's weight along the rest
 * surface in 1/m, xyz, and the joint. `skinHome` is the place that the slopes
 * belong to. `skinTurn` is what a contact, a strain or a fold adds to the unit
 * normal, carried back through the blend of the joints, and zero without one.
 */
export const SKIN_NORMAL_PARS_GLSL: string = /* glsl */ `
#ifdef USE_SKINNING

	attribute vec2 skinSlope;
	attribute vec3 skinHome;
	attribute vec3 skinTurn;
	uniform highp sampler2DArray automovieSkinSlopes;

	vec4 automovieSkinSlope( const in int k ) {
		int texel = int( skinSlope.x ) + k;
		ivec3 size = textureSize( automovieSkinSlopes, 0 );
		int row = texel / size.x;
		return texelFetch( automovieSkinSlopes, ivec3( texel % size.x, row % size.y, row / size.y ), 0 );
	}

	vec3 automovieUnit( const in vec3 v ) {
		return v / max( length( v ), 1e-20 );
	}

	vec3 automovieDualShift( const in vec4 rotation, const in vec4 dual ) {
		return rotation.w * dual.xyz - dual.w * rotation.xyz + cross( rotation.xyz, dual.xyz );
	}

#endif
`;

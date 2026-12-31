/**
 * The normal of the posed surface, one law for every vertex of every skin.
 *
 * The blend of the joints at one place turns a rest normal into that of the posed
 * surface only where the weights stay the same around it. `automovieSurface` is
 * the whole derivative of the skin: the blend, and for each joint the way that
 * its weight carries the vertex times the slope of that weight. A normal follows
 * it by its cofactor. Where the surface has collapsed, the blend alone turns it.
 *
 * For dual quaternions with the vertex as origin the way is `2 vec(d conj(r))` of
 * the blended `r` and `d` over the square of the length of `r`, whose change with
 * a weight is written out below. Another origin at `v` from the first adds
 * `cross(r, v)` to every dual part. The ways are summed in the frame of the
 * skeleton and brought to that of the mesh together. Where the rotations cancel,
 * the length is 0 and one joint alone moves the vertex, so a change of the weights
 * adds nothing.
 *
 * Tangents turn by the blend alone, which keeps the seams of a normal map.
 *
 * @reference Tarini, Panozzo and Sorkine-Hornung 2014, "Accurate and Efficient
 *   Lighting for Skinned Models": the gradients of the weights in the normal of
 *   linear and dual quaternion skins.
 */
export const SKIN_NORMAL_GLSL: string = /* glsl */ `
#ifdef USE_SKINNING

	int automovieSlopes = int( skinSlope.y );

	#ifdef AUTOMOVIE_DUAL_QUATERNION

		mat3 automovieBlend = mat3(
			automovieTurnDirection( automovieSkinRotation, vec3( 1.0, 0.0, 0.0 ) ),
			automovieTurnDirection( automovieSkinRotation, vec3( 0.0, 1.0, 0.0 ) ),
			automovieTurnDirection( automovieSkinRotation, vec3( 0.0, 0.0, 1.0 ) )
		);
		mat3 automovieSurface = automovieBlend;
		if ( automovieSlopes > 0 && automovieSkinLength > 0.0 ) {
			vec3 home = ( bindMatrix * vec4( skinHome, 1.0 ) ).xyz;
			vec4 blendDual = automovieSkinDual + vec4( cross( automovieSkinRotation.xyz, home - automovieSkinOrigin ), 0.0 );
			vec3 way = 2.0 * automovieDualShift( automovieSkinRotation, blendDual );
			mat3x4 rotations = mat3x4( 0.0 );
			mat3x4 duals = mat3x4( 0.0 );
			for ( int k = 0; k < automovieSlopes; ++ k ) {
				vec4 slope = automovieSkinSlope( k );
				vec4 rotation;
				vec4 dual;
				automovieJoint( slope.w, rotation, dual );
				rotations += outerProduct( rotation, slope.xyz );
				duals += outerProduct( dual, slope.xyz );
			}
			mat3 ways;
			for ( int k = 0; k < 3; ++ k ) {
				vec4 dual = duals[ k ] + vec4( cross( rotations[ k ].xyz, home ), 0.0 );
				ways[ k ] = automovieDualShift( automovieSkinRotation, dual )
					+ automovieDualShift( rotations[ k ], blendDual )
					- dot( automovieSkinRotation, rotations[ k ] ) * way;
			}
			automovieSurface += ( 2.0 * automovieJointScale / automovieSkinLength ) * ( mat3( bindMatrixInverse ) * ways );
		}

	#else

		mat4 skinMatrix = mat4( 0.0 );
		skinMatrix += skinWeight.x * boneMatX;
		skinMatrix += skinWeight.y * boneMatY;
		skinMatrix += skinWeight.z * boneMatZ;
		skinMatrix += skinWeight.w * boneMatW;
		skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
		mat3 automovieBlend = mat3( skinMatrix );
		mat3 automovieSurface = automovieBlend;
		if ( automovieSlopes > 0 ) {
			vec4 home = bindMatrix * vec4( skinHome, 1.0 );
			vec3 placed = ( skinMatrix * vec4( skinHome, 1.0 ) ).xyz;
			for ( int k = 0; k < automovieSlopes; ++ k ) {
				vec4 slope = automovieSkinSlope( k );
				vec3 way = ( bindMatrixInverse * ( getBoneMatrix( slope.w ) * home ) ).xyz - placed;
				automovieSurface += outerProduct( way, slope.xyz );
			}
		}

	#endif

	vec3 automovieSurfaceNormal = mat3(
		cross( automovieSurface[ 1 ], automovieSurface[ 2 ] ),
		cross( automovieSurface[ 2 ], automovieSurface[ 0 ] ),
		cross( automovieSurface[ 0 ], automovieSurface[ 1 ] )
	) * objectNormal;
	if ( length( automovieSurfaceNormal ) <= 1e-6 * length( objectNormal ) )
		automovieSurfaceNormal = automovieBlend * objectNormal;
	objectNormal = automovieUnit( automovieSurfaceNormal ) + automovieBlend * skinTurn;

	#ifdef USE_TANGENT

		objectTangent = automovieBlend * objectTangent;

	#endif

#endif
`;

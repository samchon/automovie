/**
 * The dual quaternion skinning functions, added after the skinning parameters.
 * One loop sums the four attribute influences and, after `skinRestVertex`, one
 * more the others of the vertex.
 *
 * Dual quaternion linear blending is invariant under a common rigid change
 * of coordinates (Kavan et al. 2008, doi:10.1145/1409625.1409627). Use the
 * input vertex p as origin. Each joint (R,t) then translates by R p + t - p.
 * Near a half turn this avoids subtracting large rotated positions from
 * large translations after the single-precision blend. The rotation and
 * translation follow Algorithm 1 but for the sign of each influence. The
 * algorithm turns it to the side of one influence of the vertex, so a joint
 * past a half turn changes side between two vertices and tears the skin. The
 * `DualQuaternionSkeleton` gives each joint its sign once for the pose. A plain
 * skeleton gives none, and its joints keep to the side of the bind.
 */
export const DQ_SKINNING_PARS_GLSL: string = /* glsl */ `
#ifdef USE_SKINNING

	#define AUTOMOVIE_DUAL_QUATERNION

	vec4 automovieRotationQuaternion( const in mat3 m ) {
		float trace = m[ 0 ][ 0 ] + m[ 1 ][ 1 ] + m[ 2 ][ 2 ];
		if ( trace > 0.0 ) {
			float s = 0.5 / sqrt( trace + 1.0 );
			return vec4( ( m[ 1 ][ 2 ] - m[ 2 ][ 1 ] ) * s, ( m[ 2 ][ 0 ] - m[ 0 ][ 2 ] ) * s, ( m[ 0 ][ 1 ] - m[ 1 ][ 0 ] ) * s, 0.25 / s );
		}
		if ( m[ 0 ][ 0 ] > m[ 1 ][ 1 ] && m[ 0 ][ 0 ] > m[ 2 ][ 2 ] ) {
			float s = 2.0 * sqrt( 1.0 + m[ 0 ][ 0 ] - m[ 1 ][ 1 ] - m[ 2 ][ 2 ] );
			return vec4( 0.25 * s, ( m[ 1 ][ 0 ] + m[ 0 ][ 1 ] ) / s, ( m[ 2 ][ 0 ] + m[ 0 ][ 2 ] ) / s, ( m[ 1 ][ 2 ] - m[ 2 ][ 1 ] ) / s );
		}
		if ( m[ 1 ][ 1 ] > m[ 2 ][ 2 ] ) {
			float s = 2.0 * sqrt( 1.0 + m[ 1 ][ 1 ] - m[ 0 ][ 0 ] - m[ 2 ][ 2 ] );
			return vec4( ( m[ 1 ][ 0 ] + m[ 0 ][ 1 ] ) / s, 0.25 * s, ( m[ 2 ][ 1 ] + m[ 1 ][ 2 ] ) / s, ( m[ 2 ][ 0 ] - m[ 0 ][ 2 ] ) / s );
		}
		float s = 2.0 * sqrt( 1.0 + m[ 2 ][ 2 ] - m[ 0 ][ 0 ] - m[ 1 ][ 1 ] );
		return vec4( ( m[ 2 ][ 0 ] + m[ 0 ][ 2 ] ) / s, ( m[ 2 ][ 1 ] + m[ 1 ][ 2 ] ) / s, 0.25 * s, ( m[ 0 ][ 1 ] - m[ 1 ][ 0 ] ) / s );
	}

	vec4 automovieRigidTurn( const in mat4 rigid ) {
		mat3 m = mat3( rigid );
		return automovieRotationQuaternion( m * ( ( determinant( m ) < 0.0 ? - 1.0 : 1.0 ) / length( m[ 0 ] ) ) );
	}

	vec4 automovieQuaternionProduct( const in vec4 a, const in vec4 b ) {
		return vec4( a.w * b.xyz + b.w * a.xyz + cross( a.xyz, b.xyz ), a.w * b.w - dot( a.xyz, b.xyz ) );
	}

	mat4 automovieRigidBone( const in mat4 bone ) {
		mat4 rigid = bone;
		rigid[ 0 ][ 3 ] = 0.0;
		rigid[ 1 ][ 3 ] = 0.0;
		return rigid;
	}

	mat4 automovieStretch( const in float slot, const in mat4 bone ) {
		if ( bone[ 0 ][ 3 ] == 0.0 ) return mat4( 1.0 );
		return getBoneMatrix( slot + bone[ 0 ][ 3 ] );
	}

	void automovieJointDualQuaternion( const in mat4 bone, const in vec4 left, const in vec4 right, out vec4 rotation, out vec4 dual ) {
		mat4 joint = bindMatrixInverse * automovieRigidBone( bone ) * bindMatrix;
		int texel = int( bone[ 1 ][ 3 ] );
		if ( texel == 0 ) rotation = automovieRotationQuaternion( mat3( joint ) );
		else {
			int size = textureSize( boneTexture, 0 ).x;
			vec4 turn = texelFetch( boneTexture, ivec2( texel % size, texel / size ), 0 );
			rotation = automovieQuaternionProduct( automovieQuaternionProduct( left, turn ), right );
		}
		vec3 displacement = ( joint * vec4( position, 1.0 ) ).xyz - position;
		dual = 0.5 * automovieQuaternionProduct( vec4( displacement, 0.0 ), rotation );
	}

	void automovieBlendDualQuaternion( const in mat4 bones[ 4 ], out vec4 blendRotation, out vec4 blendDual ) {
		vec4 left = automovieRigidTurn( bindMatrixInverse );
		vec4 right = automovieRigidTurn( bindMatrix );
		vec4 rotation;
		vec4 dual;
		blendRotation = vec4( 0.0 );
		blendDual = vec4( 0.0 );
		for ( int k = 0; k < 4; ++ k ) {
			automovieJointDualQuaternion( bones[ k ], left, right, rotation, dual );
			blendRotation += skinWeight[ k ] * rotation;
			blendDual += skinWeight[ k ] * dual;
		}
		#ifdef AUTOMOVIE_SKIN_REST
			for ( int k = 0; k < automovieSkinRestCount(); ++ k ) {
				vec2 influence = automovieSkinRest( k );
				automovieJointDualQuaternion( getBoneMatrix( influence.x ), left, right, rotation, dual );
				blendRotation += influence.y * rotation;
				blendDual += influence.y * dual;
			}
		#endif
		float norm = length( blendRotation );
		blendRotation /= norm;
		blendDual /= norm;
	}

	vec4 automovieStretched( const in mat4 bones[ 4 ], const in vec4 rest ) {
		vec4 sum = vec4( 0.0 );
		for ( int k = 0; k < 4; ++ k )
			sum += skinWeight[ k ] * ( automovieStretch( skinIndex[ k ], bones[ k ] ) * rest );
		#ifdef AUTOMOVIE_SKIN_REST
			for ( int k = 0; k < automovieSkinRestCount(); ++ k ) {
				vec2 influence = automovieSkinRest( k );
				sum += influence.y * ( automovieStretch( influence.x, getBoneMatrix( influence.x ) ) * rest );
			}
		#endif
		return sum;
	}

	bool automovieStretches( const in mat4 bones[ 4 ] ) {
		for ( int k = 0; k < 4; ++ k )
			if ( skinWeight[ k ] * bones[ k ][ 0 ][ 3 ] > 0.0 ) return true;
		#ifdef AUTOMOVIE_SKIN_REST
			for ( int k = 0; k < automovieSkinRestCount(); ++ k )
				if ( getBoneMatrix( automovieSkinRest( k ).x )[ 0 ][ 3 ] > 0.0 ) return true;
		#endif
		return false;
	}

	vec3 automovieRotate( const in vec4 q, const in vec3 v ) {
		return v + 2.0 * cross( q.xyz, cross( q.xyz, v ) + q.w * v );
	}

#endif
`;

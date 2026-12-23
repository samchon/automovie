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
 * translation follow Algorithm 1, also implemented by libigl in
 * https://github.com/libigl/libigl/blob/v2.5.0/include/igl/dqs.cpp.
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

	vec4 automovieQuaternionProduct( const in vec4 a, const in vec4 b ) {
		return vec4( a.w * b.xyz + b.w * a.xyz + cross( a.xyz, b.xyz ), a.w * b.w - dot( a.xyz, b.xyz ) );
	}

	mat4 automovieRigidBone( const in mat4 bone ) {
		mat4 rigid = bone;
		rigid[ 0 ][ 3 ] = 0.0;
		return rigid;
	}

	mat4 automovieStretch( const in float slot, const in mat4 bone ) {
		if ( bone[ 0 ][ 3 ] == 0.0 ) return mat4( 1.0 );
		return getBoneMatrix( slot + bone[ 0 ][ 3 ] );
	}

	void automovieJointDualQuaternion( const in mat4 bone, out vec4 rotation, out vec4 dual ) {
		mat4 joint = bindMatrixInverse * automovieRigidBone( bone ) * bindMatrix;
		rotation = automovieRotationQuaternion( mat3( joint ) );
		vec3 displacement = ( joint * vec4( position, 1.0 ) ).xyz - position;
		dual = 0.5 * automovieQuaternionProduct( vec4( displacement, 0.0 ), rotation );
	}

	void automovieAccumulate( const in vec4 rotation, const in vec4 dual, const in float weight, const in vec4 pivot, inout vec4 sumRotation, inout vec4 sumDual ) {
		float share = dot( rotation, pivot ) < 0.0 ? - weight : weight;
		sumRotation += share * rotation;
		sumDual += share * dual;
	}

	void automovieBlendDualQuaternion( const in mat4 bones[ 4 ], out vec4 blendRotation, out vec4 blendDual ) {
		vec4 rotations[ 4 ];
		vec4 duals[ 4 ];
		int largest = 0;
		for ( int k = 0; k < 4; ++ k ) {
			automovieJointDualQuaternion( bones[ k ], rotations[ k ], duals[ k ] );
			if ( skinWeight[ k ] > skinWeight[ largest ] ) largest = k;
		}
		vec4 pivot = rotations[ largest ];
		blendRotation = vec4( 0.0 );
		blendDual = vec4( 0.0 );
		for ( int k = 0; k < 4; ++ k )
			automovieAccumulate( rotations[ k ], duals[ k ], skinWeight[ k ], pivot, blendRotation, blendDual );
		#ifdef AUTOMOVIE_SKIN_REST
			for ( int k = 0; k < automovieSkinRestCount(); ++ k ) {
				vec2 influence = automovieSkinRest( k );
				vec4 rotation;
				vec4 dual;
				automovieJointDualQuaternion( getBoneMatrix( influence.x ), rotation, dual );
				automovieAccumulate( rotation, dual, influence.y, pivot, blendRotation, blendDual );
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

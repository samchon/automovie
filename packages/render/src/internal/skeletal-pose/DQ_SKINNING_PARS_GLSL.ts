import { SKIN_CANCELLED_LENGTH } from "./SKIN_CANCELLED_LENGTH";

/**
 * The dual quaternion skinning functions, added after the skinning parameters.
 * One loop sums the four attribute influences and, after `skinRestVertex`, one
 * more the others of the vertex.
 *
 * Dual quaternion linear blending is invariant under a common rigid change
 * of coordinates (Kavan et al. 2008, doi:10.1145/1409625.1409627). The sum
 * therefore runs in the frame of the skeleton, in which a `DualQuaternionSkeleton`
 * states each joint once for the pose, and the mesh carries only its finished
 * result to its own frame. An origin at `p` instead of zero adds
 * `cross(r, p)` to a dual part `d` of the rotation `r`, before or after the sum.
 *
 * The rotation and translation follow Algorithm 1 but for the sign of each
 * influence. The algorithm turns it to the side of one influence of the vertex,
 * so a joint past a half turn changes side between two vertices and tears the
 * skin. The skeleton gives each joint its sign once for the pose. A plain
 * skeleton states no joints, so they are read from its matrices and keep to the
 * side of the bind.
 *
 * Rotations with those signs can cancel. Where their sum is no longer than its
 * rounding, the vertex follows its influence with the greatest weight, the first
 * one on a tie, and the blend states the length 0. `blendSkinVertex` decides by
 * the same limit.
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

	// GLSL leaves the precision of determinant() undefined, and that of these products defined.
	float automovieRigidScale( const in mat3 m ) {
		return ( dot( cross( m[ 0 ], m[ 1 ] ), m[ 2 ] ) < 0.0 ? - 1.0 : 1.0 ) * length( m[ 0 ] );
	}

	vec4 automovieRigidTurn( const in mat4 rigid ) {
		mat3 m = mat3( rigid );
		return automovieRotationQuaternion( m * ( 1.0 / automovieRigidScale( m ) ) );
	}

	vec4 automovieQuaternionProduct( const in vec4 a, const in vec4 b ) {
		return vec4( a.w * b.xyz + b.w * a.xyz + cross( a.xyz, b.xyz ), a.w * b.w - dot( a.xyz, b.xyz ) );
	}

	vec4 automovieBoneTexel( const in int fromEnd ) {
		int size = textureSize( boneTexture, 0 ).x;
		int texel = size * size - 1 - fromEnd;
		return texelFetch( boneTexture, ivec2( texel % size, texel / size ), 0 );
	}

	// The one signed scale of every joint, whether the skeleton states its joints,
	// and the turn of the mesh that gives those of a plain skeleton their side.
	float automovieJointScale;
	bool automovieJointsStated;
	vec4 automovieJointSide;

	void automovieReadSkeleton() {
		vec4 last = automovieBoneTexel( 0 );
		automovieJointsStated = last.w == 2.0;
		automovieJointScale = last.x;
		automovieJointSide = vec4( 0.0 );
		if ( ! automovieJointsStated ) {
			automovieJointScale = automovieRigidScale( mat3( getBoneMatrix( skinIndex.x ) ) );
			vec4 turn = automovieQuaternionProduct( automovieRigidTurn( bindMatrix ), automovieRigidTurn( bindMatrixInverse ) );
			automovieJointSide = vec4( - turn.xyz, turn.w );
		}
	}

	void automovieJoint( const in float index, out vec4 rotation, out vec4 dual ) {
		if ( automovieJointsStated ) {
			int pair = 2 * int( index );
			rotation = automovieBoneTexel( pair + 1 );
			dual = automovieBoneTexel( pair + 2 );
		}
		else {
			mat4 bone = getBoneMatrix( index );
			rotation = automovieRigidTurn( bone );
			if ( dot( rotation, automovieJointSide ) < 0.0 ) rotation = - rotation;
			dual = ( 0.5 / automovieJointScale ) * automovieQuaternionProduct( vec4( bone[ 3 ].xyz, 0.0 ), rotation );
		}
	}

	// The joint of the first influence with the greatest weight.
	float automovieHeaviestJoint() {
		vec2 most = vec2( skinIndex.x, skinWeight.x );
		for ( int k = 1; k < 4; ++ k ) {
			if ( skinWeight[ k ] > most.y ) most = vec2( skinIndex[ k ], skinWeight[ k ] );
		}
		#ifdef AUTOMOVIE_SKIN_REST
			for ( int k = 0; k < automovieSkinRestCount(); ++ k ) {
				vec2 influence = automovieSkinRest( k );
				if ( influence.y > most.y ) most = influence;
			}
		#endif
		return most.x;
	}

	// The length is that of the summed rotation, or 0 where a joint alone moves the vertex.
	void automovieBlendDualQuaternion( out vec4 blendRotation, out vec4 blendDual, out float blendLength ) {
		automovieReadSkeleton();
		vec4 rotation;
		vec4 dual;
		blendRotation = vec4( 0.0 );
		blendDual = vec4( 0.0 );
		for ( int k = 0; k < 4; ++ k ) {
			automovieJoint( skinIndex[ k ], rotation, dual );
			blendRotation += skinWeight[ k ] * rotation;
			blendDual += skinWeight[ k ] * dual;
		}
		#ifdef AUTOMOVIE_SKIN_REST
			for ( int k = 0; k < automovieSkinRestCount(); ++ k ) {
				vec2 influence = automovieSkinRest( k );
				automovieJoint( influence.x, rotation, dual );
				blendRotation += influence.y * rotation;
				blendDual += influence.y * dual;
			}
		#endif
		blendLength = length( blendRotation );
		float influences = 4.0;
		#ifdef AUTOMOVIE_SKIN_REST
			influences += float( automovieSkinRestCount() );
		#endif
		if ( blendLength <= ( influences + 1.0 ) * ${SKIN_CANCELLED_LENGTH} ) {
			automovieJoint( automovieHeaviestJoint(), rotation, dual );
			float size = length( rotation );
			blendRotation = rotation / size;
			blendDual = dual / size;
			blendLength = 0.0;
			return;
		}
		blendRotation /= blendLength;
		blendDual /= blendLength;
	}

	vec3 automovieDualShift( const in vec4 rotation, const in vec4 dual ) {
		return rotation.w * dual.xyz - dual.w * rotation.xyz + cross( rotation.xyz, dual.xyz );
	}

	vec3 automovieRotate( const in vec4 q, const in vec3 v ) {
		return v + 2.0 * cross( q.xyz, cross( q.xyz, v ) + q.w * v );
	}

	// A direction of the mesh at rest, turned by a blend and still in the mesh's frame.
	vec3 automovieTurnDirection( const in vec4 rotation, const in vec3 direction ) {
		return mat3( bindMatrixInverse ) * ( automovieJointScale * automovieRotate( rotation, mat3( bindMatrix ) * direction ) );
	}

#endif
`;

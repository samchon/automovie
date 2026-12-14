/**
 * The dual quaternion skinning functions, added after the skinning parameters.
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

	#ifdef AUTOMOVIE_SKINNING_8
		attribute vec4 skinIndex1;
		attribute vec4 skinWeight1;
	#endif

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

	void automovieBlendDualQuaternion( const in mat4 bx, const in mat4 by, const in mat4 bz, const in mat4 bw, const in vec4 weights, out vec4 blendRotation, out vec4 blendDual ) {
		vec4 rx; vec4 dx; automovieJointDualQuaternion( bx, rx, dx );
		vec4 ry; vec4 dy; automovieJointDualQuaternion( by, ry, dy );
		vec4 rz; vec4 dz; automovieJointDualQuaternion( bz, rz, dz );
		vec4 rw; vec4 dw; automovieJointDualQuaternion( bw, rw, dw );
		vec4 pivot = rx;
		float best = weights.x;
		if ( weights.y > best ) { best = weights.y; pivot = ry; }
		if ( weights.z > best ) { best = weights.z; pivot = rz; }
		if ( weights.w > best ) { best = weights.w; pivot = rw; }
		float wx = dot( rx, pivot ) < 0.0 ? - weights.x : weights.x;
		float wy = dot( ry, pivot ) < 0.0 ? - weights.y : weights.y;
		float wz = dot( rz, pivot ) < 0.0 ? - weights.z : weights.z;
		float ww = dot( rw, pivot ) < 0.0 ? - weights.w : weights.w;
		blendRotation = wx * rx + wy * ry + wz * rz + ww * rw;
		blendDual = wx * dx + wy * dy + wz * dz + ww * dw;
		float norm = length( blendRotation );
		blendRotation /= norm;
		blendDual /= norm;
	}

	#ifdef AUTOMOVIE_SKINNING_8
		void automovieBlendDualQuaternion8(
			const in mat4 bx, const in mat4 by, const in mat4 bz, const in mat4 bw, const in vec4 w0,
			const in mat4 bx1, const in mat4 by1, const in mat4 bz1, const in mat4 bw1, const in vec4 w1,
			out vec4 blendRotation, out vec4 blendDual
		) {
			vec4 r0; vec4 d0; automovieJointDualQuaternion( bx, r0, d0 );
			vec4 r1; vec4 d1; automovieJointDualQuaternion( by, r1, d1 );
			vec4 r2; vec4 d2; automovieJointDualQuaternion( bz, r2, d2 );
			vec4 r3; vec4 d3; automovieJointDualQuaternion( bw, r3, d3 );
			vec4 r4; vec4 d4; automovieJointDualQuaternion( bx1, r4, d4 );
			vec4 r5; vec4 d5; automovieJointDualQuaternion( by1, r5, d5 );
			vec4 r6; vec4 d6; automovieJointDualQuaternion( bz1, r6, d6 );
			vec4 r7; vec4 d7; automovieJointDualQuaternion( bw1, r7, d7 );
			vec4 pivot = r0;
			float best = w0.x;
			if ( w0.y > best ) { best = w0.y; pivot = r1; }
			if ( w0.z > best ) { best = w0.z; pivot = r2; }
			if ( w0.w > best ) { best = w0.w; pivot = r3; }
			if ( w1.x > best ) { best = w1.x; pivot = r4; }
			if ( w1.y > best ) { best = w1.y; pivot = r5; }
			if ( w1.z > best ) { best = w1.z; pivot = r6; }
			if ( w1.w > best ) { pivot = r7; }
			float k0 = dot( r0, pivot ) < 0.0 ? - w0.x : w0.x;
			float k1 = dot( r1, pivot ) < 0.0 ? - w0.y : w0.y;
			float k2 = dot( r2, pivot ) < 0.0 ? - w0.z : w0.z;
			float k3 = dot( r3, pivot ) < 0.0 ? - w0.w : w0.w;
			float k4 = dot( r4, pivot ) < 0.0 ? - w1.x : w1.x;
			float k5 = dot( r5, pivot ) < 0.0 ? - w1.y : w1.y;
			float k6 = dot( r6, pivot ) < 0.0 ? - w1.z : w1.z;
			float k7 = dot( r7, pivot ) < 0.0 ? - w1.w : w1.w;
			blendRotation = k0 * r0 + k1 * r1 + k2 * r2 + k3 * r3 + k4 * r4 + k5 * r5 + k6 * r6 + k7 * r7;
			blendDual = k0 * d0 + k1 * d1 + k2 * d2 + k3 * d3 + k4 * d4 + k5 * d5 + k6 * d6 + k7 * d7;
			float norm = length( blendRotation );
			blendRotation /= norm;
			blendDual /= norm;
		}
	#endif

	vec3 automovieRotate( const in vec4 q, const in vec3 v ) {
		return v + 2.0 * cross( q.xyz, cross( q.xyz, v ) + q.w * v );
	}

#endif
`;

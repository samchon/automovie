/**
 * The once-per-vertex dual quaternion blend and each influence's stretch,
 * added after the skinning base.
 */
export const DQ_SKINNING_BASE_GLSL: string = /* glsl */ `
#ifdef USE_SKINNING

	vec4 automovieSkinRotation;
	vec4 automovieSkinDual;
	#ifdef AUTOMOVIE_SKINNING_8
		mat4 boneMatX1 = getBoneMatrix( skinIndex1.x );
		mat4 boneMatY1 = getBoneMatrix( skinIndex1.y );
		mat4 boneMatZ1 = getBoneMatrix( skinIndex1.z );
		mat4 boneMatW1 = getBoneMatrix( skinIndex1.w );
		automovieBlendDualQuaternion8(
			boneMatX, boneMatY, boneMatZ, boneMatW, skinWeight,
			boneMatX1, boneMatY1, boneMatZ1, boneMatW1, skinWeight1,
			automovieSkinRotation, automovieSkinDual
		);
	#else
		automovieBlendDualQuaternion( boneMatX, boneMatY, boneMatZ, boneMatW, skinWeight, automovieSkinRotation, automovieSkinDual );
	#endif
	mat4 automovieStretchX = automovieStretch( skinIndex.x, boneMatX );
	mat4 automovieStretchY = automovieStretch( skinIndex.y, boneMatY );
	mat4 automovieStretchZ = automovieStretch( skinIndex.z, boneMatZ );
	mat4 automovieStretchW = automovieStretch( skinIndex.w, boneMatW );
	#ifdef AUTOMOVIE_SKINNING_8
		mat4 automovieStretchX1 = automovieStretch( skinIndex1.x, boneMatX1 );
		mat4 automovieStretchY1 = automovieStretch( skinIndex1.y, boneMatY1 );
		mat4 automovieStretchZ1 = automovieStretch( skinIndex1.z, boneMatZ1 );
		mat4 automovieStretchW1 = automovieStretch( skinIndex1.w, boneMatW1 );
	#endif

#endif
`;

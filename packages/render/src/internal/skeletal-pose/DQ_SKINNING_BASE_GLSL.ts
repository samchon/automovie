/** The once-per-vertex dual quaternion blend, added after the skinning base. */
export const DQ_SKINNING_BASE_GLSL: string = /* glsl */ `
#ifdef USE_SKINNING

	mat4 automovieBones[ 4 ] = mat4[ 4 ]( boneMatX, boneMatY, boneMatZ, boneMatW );
	vec4 automovieSkinRotation;
	vec4 automovieSkinDual;
	float automovieSkinLength;
	automovieBlendDualQuaternion( automovieBones, automovieSkinRotation, automovieSkinDual, automovieSkinLength );

#endif
`;

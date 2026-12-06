/** The once-per-vertex dual quaternion blend, added after the skinning base. */
export const DQ_SKINNING_BASE_GLSL: string = /* glsl */ `
#ifdef USE_SKINNING

	vec4 automovieSkinRotation;
	vec4 automovieSkinDual;
	automovieBlendDualQuaternion( boneMatX, boneMatY, boneMatZ, boneMatW, skinWeight, automovieSkinRotation, automovieSkinDual );

#endif
`;

/**
 * The morphed position moved by the blended unit dual quaternion. The blend
 * uses the input vertex as origin, so only the offset of the morph needs
 * rotation before restoring the origin.
 */
export const DQ_SKINNING_POSITION_GLSL: string = /* glsl */ `
#ifdef USE_SKINNING

	vec3 automovieDisplacement = automovieRotate( automovieSkinRotation, transformed - position )
		+ 2.0 * ( automovieSkinRotation.w * automovieSkinDual.xyz
			- automovieSkinDual.w * automovieSkinRotation.xyz
			+ cross( automovieSkinRotation.xyz, automovieSkinDual.xyz ) );
	transformed = position + automovieDisplacement;

#endif
`;

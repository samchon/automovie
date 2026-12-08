/** The normal and tangent turn by the blended rotation alone. */
export const DQ_SKINNING_NORMAL_GLSL: string = /* glsl */ `
#ifdef USE_SKINNING

	objectNormal = automovieRotate( automovieSkinRotation, objectNormal );

	#ifdef USE_TANGENT

		objectTangent = automovieRotate( automovieSkinRotation, objectTangent );

	#endif

#endif
`;

/**
 * The normal and tangent turn by the blended rotation alone, which is the whole
 * law where the weights stay the same. `skinNormalVertex` puts the law for
 * weights that change in its place.
 */
export const DQ_SKINNING_NORMAL_GLSL: string = /* glsl */ `
#ifdef USE_SKINNING

	objectNormal = automovieTurnDirection( automovieSkinRotation, objectNormal );

	#ifdef USE_TANGENT

		objectTangent = automovieTurnDirection( automovieSkinRotation, objectTangent );

	#endif

#endif
`;

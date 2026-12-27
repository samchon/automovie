/**
 * The once-per-vertex dual quaternion blend, added after the skinning base. Its
 * origin is the vertex at rest in the skeleton's frame. Nothing reads the four
 * matrices of the chunk before it.
 */
export const DQ_SKINNING_BASE_GLSL: string = /* glsl */ `
#ifdef USE_SKINNING

	vec4 automovieSkinRotation;
	vec4 automovieSkinDual;
	float automovieSkinLength;
	automovieBlendDualQuaternion( automovieSkinRotation, automovieSkinDual, automovieSkinLength );
	vec3 automovieSkinOrigin = ( bindMatrix * vec4( position, 1.0 ) ).xyz;
	automovieSkinDual.xyz += cross( automovieSkinRotation.xyz, automovieSkinOrigin );

#endif
`;

/**
 * The morphed position moved by the blended unit dual quaternion. The blend has
 * the vertex at rest as its origin, so only the offset of the morph needs the
 * rotation.
 */
export const DQ_SKINNING_POSITION_GLSL: string = /* glsl */ `
#ifdef USE_SKINNING

	vec3 automoviePosed = automovieSkinOrigin
		+ 2.0 * automovieDualShift( automovieSkinRotation, automovieSkinDual )
		+ automovieRotate( automovieSkinRotation, mat3( bindMatrix ) * ( transformed - position ) );
	transformed = ( bindMatrixInverse * vec4( automovieJointScale * automoviePosed, 1.0 ) ).xyz;

#endif
`;

/**
 * The morphed position stretched by the weighted mean of its influences'
 * stretches, then moved by the blended unit dual quaternion.
 */
export const DQ_SKINNING_POSITION_GLSL: string = /* glsl */ `
#ifdef USE_SKINNING

	vec4 automovieRest = vec4( transformed, 1.0 );
	transformed = ( skinWeight.x * ( automovieStretchX * automovieRest ).xyz + skinWeight.y * ( automovieStretchY * automovieRest ).xyz + skinWeight.z * ( automovieStretchZ * automovieRest ).xyz + skinWeight.w * ( automovieStretchW * automovieRest ).xyz ) / ( skinWeight.x + skinWeight.y + skinWeight.z + skinWeight.w );
	transformed = automovieRotate( automovieSkinRotation, transformed ) + 2.0 * ( automovieSkinRotation.w * automovieSkinDual.xyz - automovieSkinDual.w * automovieSkinRotation.xyz + cross( automovieSkinRotation.xyz, automovieSkinDual.xyz ) );

#endif
`;

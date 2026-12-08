/** The morphed position under the blended unit dual quaternion. */
export const DQ_SKINNING_POSITION_GLSL: string = /* glsl */ `
#ifdef USE_SKINNING

	transformed = automovieRotate( automovieSkinRotation, transformed ) + 2.0 * ( automovieSkinRotation.w * automovieSkinDual.xyz - automovieSkinDual.w * automovieSkinRotation.xyz + cross( automovieSkinRotation.xyz, automovieSkinDual.xyz ) );

#endif
`;

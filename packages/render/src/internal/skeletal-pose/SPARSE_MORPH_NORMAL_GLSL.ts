/**
 * Vertex normal accumulation loop for CSR sparse GPU morph targets (#5149),
 * sampling the optional `RGBA16F` normal delta table only when active and
 * summing deltas into a local accumulator before adding to `objectNormal`.
 */
export const SPARSE_MORPH_NORMAL_GLSL: string = /* glsl */ `
if ( automovieMorphHasNorm != 0 ) {
	int automovieMorphNormStart = int( automovieFetchMorphOffset( automovieMorphNormOffsets, automovieMorphNormOffsetSize, gl_VertexID ) );
	int automovieMorphNormEnd = int( automovieFetchMorphOffset( automovieMorphNormOffsets, automovieMorphNormOffsetSize, gl_VertexID + 1 ) );
	vec3 automovieMorphNormDelta = vec3( 0.0 );
	for ( int automovieMorphNormEntry = automovieMorphNormStart; automovieMorphNormEntry < automovieMorphNormEnd; ++ automovieMorphNormEntry ) {
		vec4 automovieMorphNormData = automovieFetchMorphDelta( automovieMorphNormEntries, automovieMorphNormEntrySize, automovieMorphNormEntry );
		float automovieMorphNormWeight = automovieReadMorphInfluence( automovieReadMorphNormTarget( automovieMorphNormData.w ) );
		if ( automovieMorphNormWeight != 0.0 ) {
			automovieMorphNormDelta += automovieMorphNormData.xyz * automovieMorphNormWeight;
		}
	}
	objectNormal += automovieMorphNormDelta;
}
`;

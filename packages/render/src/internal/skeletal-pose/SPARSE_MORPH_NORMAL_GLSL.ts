/**
 * Vertex normal accumulation loop for CSR sparse GPU morph targets (#5149),
 * sampling the optional `RGBA16F` normal delta table only when active.
 */
export const SPARSE_MORPH_NORMAL_GLSL: string = /* glsl */ `
if ( automovieMorphHasNorm != 0 ) {
	int automovieMorphNormStart = int( automovieFetchMorphOffset( automovieMorphNormOffsets, automovieMorphNormOffsetSize, gl_VertexID ) );
	int automovieMorphNormEnd = int( automovieFetchMorphOffset( automovieMorphNormOffsets, automovieMorphNormOffsetSize, gl_VertexID + 1 ) );
	for ( int automovieMorphNormEntry = automovieMorphNormStart; automovieMorphNormEntry < automovieMorphNormEnd; ++ automovieMorphNormEntry ) {
		vec4 automovieMorphNormData = automovieFetchMorphDelta( automovieMorphNormEntries, automovieMorphNormEntrySize, automovieMorphNormEntry );
		float automovieMorphNormWeight = automovieReadMorphInfluence( int( automovieMorphNormData.w + 0.5 ) );
		if ( automovieMorphNormWeight != 0.0 ) {
			objectNormal += automovieMorphNormData.xyz * automovieMorphNormWeight;
		}
	}
}
`;

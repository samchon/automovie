/**
 * Vertex position accumulation loop for CSR sparse GPU morph targets (#5149).
 * Entries for each `gl_VertexID` are stored in strictly ascending target-index
 * order, matching Three's Float32 additive accumulation order bit-for-bit.
 */
export const SPARSE_MORPH_POSITION_GLSL: string = /* glsl */ `
if ( automovieMorphHasPos != 0 ) {
	int automovieMorphStart = int( automovieFetchMorphOffset( automovieMorphPosOffsets, automovieMorphPosOffsetSize, gl_VertexID ) );
	int automovieMorphEnd = int( automovieFetchMorphOffset( automovieMorphPosOffsets, automovieMorphPosOffsetSize, gl_VertexID + 1 ) );
	for ( int automovieMorphEntry = automovieMorphStart; automovieMorphEntry < automovieMorphEnd; ++ automovieMorphEntry ) {
		vec4 automovieMorphData = automovieFetchMorphDelta( automovieMorphPosEntries, automovieMorphPosEntrySize, automovieMorphEntry );
		float automovieMorphWeight = automovieReadMorphInfluence( int( automovieMorphData.w + 0.5 ) );
		if ( automovieMorphWeight != 0.0 ) {
			transformed += automovieMorphData.xyz * automovieMorphWeight;
		}
	}
}
`;

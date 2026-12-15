/**
 * Vertex position accumulation loop for CSR sparse GPU morph targets (#5149).
 * Entries for each `gl_VertexID` are stored in strictly ascending target-index
 * order and summed into a local delta before adding once to `transformed`,
 * avoiding repeated Float32 rounding against large base coordinates (such as
 * head height `y ~ 1.7 m`) when many facial targets overlap.
 */
export const SPARSE_MORPH_POSITION_GLSL: string = /* glsl */ `
if ( automovieMorphHasPos != 0 ) {
	int automovieMorphStart = int( automovieFetchMorphOffset( automovieMorphPosOffsets, automovieMorphPosOffsetSize, gl_VertexID ) );
	int automovieMorphEnd = int( automovieFetchMorphOffset( automovieMorphPosOffsets, automovieMorphPosOffsetSize, gl_VertexID + 1 ) );
	vec3 automovieMorphDelta = vec3( 0.0 );
	for ( int automovieMorphEntry = automovieMorphStart; automovieMorphEntry < automovieMorphEnd; ++ automovieMorphEntry ) {
		vec4 automovieMorphData = automovieFetchMorphDelta( automovieMorphPosEntries, automovieMorphPosEntrySize, automovieMorphEntry );
		float automovieMorphWeight = automovieReadMorphInfluence( int( automovieMorphData.w + 0.5 ) );
		if ( automovieMorphWeight != 0.0 ) {
			automovieMorphDelta += automovieMorphData.xyz * automovieMorphWeight;
		}
	}
	transformed += automovieMorphDelta;
}
`;

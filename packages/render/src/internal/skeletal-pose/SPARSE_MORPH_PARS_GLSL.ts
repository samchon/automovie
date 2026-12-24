/**
 * Vertex shader declarations and lookup helpers for CSR sparse GPU morph
 * targets (#5149). Influences pack four per `vec4` in 64 uniform vectors, well
 * within the vertex uniform floor of WebGL2; a region with more than those 256
 * targets reads them from a one-channel texture, whose size is zero otherwise.
 */
export const SPARSE_MORPH_PARS_GLSL: string = /* glsl */ `
uniform highp usampler2DArray automovieMorphPosOffsets;
uniform highp sampler2DArray automovieMorphPosEntries;
uniform ivec2 automovieMorphPosOffsetSize;
uniform ivec2 automovieMorphPosEntrySize;
uniform highp usampler2DArray automovieMorphNormOffsets;
uniform highp sampler2DArray automovieMorphNormEntries;
uniform ivec2 automovieMorphNormOffsetSize;
uniform ivec2 automovieMorphNormEntrySize;
uniform int automovieMorphHasPos;
uniform int automovieMorphHasNorm;
uniform int automovieMorphNormByPattern;
uniform vec4 automovieMorphInfluences[ 64 ];
uniform highp sampler2DArray automovieMorphInfluenceTable;
uniform ivec2 automovieMorphInfluenceTableSize;

ivec3 automoviePlaceMorphTexel( const in ivec2 size, const in int index ) {
	int row = index / size.x;
	int layer = row / size.y;
	return ivec3( index - row * size.x, row - layer * size.y, layer );
}

float automovieReadMorphInfluence( const in int targetIndex ) {
	if ( automovieMorphInfluenceTableSize.x > 0 ) {
		return texelFetch( automovieMorphInfluenceTable, automoviePlaceMorphTexel( automovieMorphInfluenceTableSize, targetIndex ), 0 ).r;
	}
	vec4 pack = automovieMorphInfluences[ targetIndex >> 2 ];
	int lane = targetIndex & 3;
	return lane == 0 ? pack.x : ( lane == 1 ? pack.y : ( lane == 2 ? pack.z : pack.w ) );
}

int automovieReadMorphNormTarget( const in float channel ) {
	return automovieMorphNormByPattern == 0
		? int( channel + 0.5 )
		: int( packHalf2x16( vec2( channel, 0.0 ) ) & 0xffffu ) - 1024;
}

uint automovieFetchMorphOffset( highp usampler2DArray table, const in ivec2 size, const in int index ) {
	return texelFetch( table, automoviePlaceMorphTexel( size, index ), 0 ).r;
}

vec4 automovieFetchMorphDelta( highp sampler2DArray table, const in ivec2 size, const in int index ) {
	return texelFetch( table, automoviePlaceMorphTexel( size, index ), 0 );
}
`;

/**
 * Vertex shader declarations and lookup helpers for CSR sparse GPU morph
 * targets (#5149). Influences pack four per `vec4` in 64 uniform vectors, well
 * within the vertex uniform floor of WebGL2; a region with more than those 256
 * targets reads them from a one-channel texture, whose size is zero otherwise.
 */
export const SPARSE_MORPH_PARS_GLSL: string = /* glsl */ `
uniform highp usampler2D automovieMorphPosOffsets;
uniform highp sampler2D automovieMorphPosEntries;
uniform ivec2 automovieMorphPosOffsetSize;
uniform ivec2 automovieMorphPosEntrySize;
uniform highp usampler2D automovieMorphNormOffsets;
uniform highp sampler2D automovieMorphNormEntries;
uniform ivec2 automovieMorphNormOffsetSize;
uniform ivec2 automovieMorphNormEntrySize;
uniform int automovieMorphHasPos;
uniform int automovieMorphHasNorm;
uniform int automovieMorphNormByPattern;
uniform vec4 automovieMorphInfluences[ 64 ];
uniform highp sampler2D automovieMorphInfluenceTable;
uniform ivec2 automovieMorphInfluenceTableSize;

float automovieReadMorphInfluence( const in int targetIndex ) {
	if ( automovieMorphInfluenceTableSize.x > 0 ) {
		int y = targetIndex / automovieMorphInfluenceTableSize.x;
		int x = targetIndex - y * automovieMorphInfluenceTableSize.x;
		return texelFetch( automovieMorphInfluenceTable, ivec2( x, y ), 0 ).r;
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

uint automovieFetchMorphOffset( highp usampler2D table, const in ivec2 size, const in int index ) {
	int y = index / size.x;
	int x = index - y * size.x;
	return texelFetch( table, ivec2( x, y ), 0 ).r;
}

vec4 automovieFetchMorphDelta( highp sampler2D table, const in ivec2 size, const in int index ) {
	int y = index / size.x;
	int x = index - y * size.x;
	return texelFetch( table, ivec2( x, y ), 0 );
}
`;

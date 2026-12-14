/**
 * Vertex shader declarations and lookup helpers for CSR sparse GPU morph
 * targets (#5149). Influences pack four per `vec4` (256 targets in 64 uniform
 * vectors) so every WebGL2 implementation stays well within its vertex uniform
 * vector floor.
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
uniform vec4 automovieMorphInfluences[ 64 ];

float automovieReadMorphInfluence( const in int targetIndex ) {
	vec4 pack = automovieMorphInfluences[ targetIndex >> 2 ];
	int lane = targetIndex & 3;
	return lane == 0 ? pack.x : ( lane == 1 ? pack.y : ( lane == 2 ? pack.z : pack.w ) );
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

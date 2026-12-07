import type { IAutoMovieProceduralSurface } from "@automovie/interface";

/**
 * The function body of each kind.
 */
export const PROCEDURAL_PATTERN_BODIES: Record<
  IAutoMovieProceduralSurface["kind"],
  string
> = {
  plaster:
    "\treturn clamp( 0.5 + 0.5 * autoMovieProceduralFractal( uProceduralSeed, p / s ), 0.0, 1.0 );",
  clay: "\treturn clamp( 0.5 + 0.5 * autoMovieProceduralFractal( uProceduralSeed, p / s ), 0.0, 1.0 );",
  stone: [
    "\tvec2 f = autoMovieProceduralCells( uProceduralSeed, p / s );",
    "\tfloat n = 0.5 + 0.5 * autoMovieProceduralFractal( uProceduralSeed, p / s );",
    "\treturn clamp( 0.75 * clamp( f.y - f.x, 0.0, 1.0 ) + 0.25 * n, 0.0, 1.0 );",
  ].join("\n"),
  wood: [
    "\tfloat radius = length( vec2( dot( uProceduralAcross, p ), dot( uProceduralNormal, p ) ) )",
    "\t\t+ 0.3 * s * autoMovieProceduralFractal( uProceduralSeed, p / ( 4.0 * s ) );",
    "\treturn clamp( 0.5 - 0.5 * cos( 6.283185307179586 * radius / s ), 0.0, 1.0 );",
  ].join("\n"),
  fabric: [
    "\tfloat a = dot( uProceduralAlong, p ) / s;",
    "\tfloat b = dot( uProceduralAcross, p ) / s;",
    "\tfloat fi = floor( b );",
    "\tfloat fj = floor( a );",
    "\tint i = int( fi );",
    "\tint j = int( fj );",
    "\tfloat warpSign = ( i & 1 ) == 0 ? 1.0 : -1.0;",
    "\tfloat weftSign = ( j & 1 ) == 0 ? 1.0 : -1.0;",
    "\tfloat warpProfile = sin( 3.141592653589793 * ( b - fi ) );",
    "\tfloat weftProfile = sin( 3.141592653589793 * ( a - fj ) );",
    "\tfloat warp = warpProfile * warpProfile * ( 0.5 + 0.5 * warpSign * sin( 3.141592653589793 * a ) )",
    "\t\t* ( 0.8 + 0.2 * float( autoMovieProceduralCell( autoMovieProceduralKey( uProceduralSeed, 32u ), ivec3( i, 0, 0 ) ).x ) * ( 1.0 / 4294967296.0 ) );",
    "\tfloat weft = weftProfile * weftProfile * ( 0.5 - 0.5 * weftSign * sin( 3.141592653589793 * b ) )",
    "\t\t* ( 0.8 + 0.2 * float( autoMovieProceduralCell( autoMovieProceduralKey( uProceduralSeed, 33u ), ivec3( j, 0, 0 ) ).x ) * ( 1.0 / 4294967296.0 ) );",
    "\treturn clamp( max( warp, weft ), 0.0, 1.0 );",
  ].join("\n"),
  brushedMetal: [
    "\tvec3 q = vec3( dot( uProceduralAlong, p ), 100.0 * dot( uProceduralAcross, p ), 100.0 * dot( uProceduralNormal, p ) ) / s;",
    "\treturn clamp( 0.5 + 0.5 * autoMovieProceduralFractal( uProceduralSeed, q ), 0.0, 1.0 );",
  ].join("\n"),
};

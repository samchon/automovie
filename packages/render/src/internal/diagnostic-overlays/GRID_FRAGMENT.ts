/**
 * Fragment stage of the floor grid.
 *
 * For the lines across one axis, `pixel` is the length on the floor one pixel
 * spans along that axis, and a line covers a pixel by how far its edge reaches
 * into it. Lines closer together than four strokes are left out, those from
 * four to eight fade in, and the lines ten times as far apart stand under them,
 * so a far floor thins out instead of flickering.
 *
 * Coordinates are counted from the line nearest the camera, `gridOrigin`, an
 * integer number of steps, so lines near the eye stay sharp a kilometre from
 * the world origin.
 */
export const GRID_FRAGMENT: string = `
uniform float gridStep;
uniform float gridStroke;
uniform ivec2 gridOrigin;
uniform vec2 gridFirst;
uniform vec2 gridLast;
uniform vec2 gridMin;
uniform vec2 gridMax;
uniform vec3 lineColor;
uniform vec3 axisColor;
uniform vec2 gridShown;
varying vec2 vGrid;
#include <common>
#include <clipping_planes_pars_fragment>

float gridCover( const in float away, const in float pixel ) {
  return clamp( 0.5 * gridStroke + 0.5 - away / pixel, 0.0, 1.0 );
}

float gridLine( const in int axis, const in int period, const in float pixel ) {
  int origin = gridOrigin[ axis ];
  int phase = origin >= 0 ? origin % period : period - 1 - ( - 1 - origin ) % period;
  float spacing = gridStep * float( period );
  float cell = vGrid[ axis ] / spacing + float( phase ) / float( period );
  float line = floor( cell + 0.5 );
  float index = line * float( period ) - float( phase );
  if ( index < gridFirst[ axis ] - 0.5 || index > gridLast[ axis ] + 0.5 ) return 0.0;
  if ( abs( index + float( origin ) ) < 0.5 ) return 0.0;
  return gridCover( abs( cell - line ) * spacing, pixel );
}

void main() {
  #include <clipping_planes_fragment>
  vec2 across = dFdx( vGrid );
  vec2 down = dFdy( vGrid );
  float line = 0.0;
  float axes = 0.0;
  for ( int axis = 0; axis < 2; ++ axis ) {
    int along = 1 - axis;
    if ( vGrid[ along ] < gridMin[ along ] || vGrid[ along ] > gridMax[ along ] ) continue;
    float pixel = max( length( vec2( across[ axis ], down[ axis ] ) ), 1e-30 );
    float narrow = 4.0 * gridStroke * pixel;
    int period = 1;
    for ( int decade = 0; decade < 8; ++ decade ) {
      if ( gridStep * float( period ) > narrow ) break;
      period *= 10;
    }
    float shown = clamp( gridStep * float( period ) / narrow - 1.0, 0.0, 1.0 );
    line = max( line, max( shown * gridLine( axis, period, pixel ), gridLine( axis, period * 10, pixel ) ) );
    float zero = - float( gridOrigin[ axis ] );
    if ( zero > gridFirst[ axis ] - 0.5 && zero < gridLast[ axis ] + 0.5 )
      axes = max( axes, gridCover( abs( vGrid[ axis ] - zero * gridStep ), pixel ) );
  }
  line *= gridShown.x;
  axes *= gridShown.y;
  float alpha = max( line, axes );
  if ( alpha <= 0.0 ) discard;
  gl_FragColor = vec4( mix( lineColor, axisColor, axes ), alpha );
  #include <colorspace_fragment>
}
`;

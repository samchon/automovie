/**
 * The shader functions of a look, equal to `AutoMovieFilmLook.apply`: the
 * channels' own table read linearly, and the common table over the tetrahedron
 * that holds the colour.
 *
 * `ditherStep` is a value in [-0.5, 0.5) for a pixel, whose neighbours take
 * values far from each other.
 *
 * @reference Kasson, Nin, Plouffe & Hafner, "Performing color space conversions
 *   with three-dimensional linear interpolation", Journal of Electronic Imaging
 *   4(3), 1995: tetrahedral interpolation.
 * @reference Jimenez, "Next Generation Post Processing in Call of Duty: Advanced
 *   Warfare", SIGGRAPH 2014 Advances in Real-Time Rendering: interleaved
 *   gradient noise.
 */
export const FILM_LOOK_GLSL: string = /* glsl */ `
// 0 none, 1 read by the encoded picture, 2 read by the light's stops.
uniform int uLook;
uniform vec2 uLookStops;
uniform highp sampler2D tCurves;
uniform int uCurves;
uniform vec3 uCurvesMinimum;
uniform vec3 uCurvesMaximum;
uniform highp sampler3D tLattice;
uniform int uLattice;
uniform vec3 uLatticeMinimum;
uniform vec3 uLatticeMaximum;

vec3 curveEntry(int index) {
  int row = textureSize(tCurves, 0).x;
  return texelFetch(tCurves, ivec2(index % row, index / row), 0).rgb;
}

vec3 applyLook(vec3 c) {
  if (uLook == 2) {
    // This light stands for none: its stop is below every range.
    c = (log2(max(c, vec3(1e-37))) - uLookStops.x) / (uLookStops.y - uLookStops.x);
  }
  if (uCurves > 0) {
    vec3 place = clamp((c - uCurvesMinimum) / (uCurvesMaximum - uCurvesMinimum), 0.0, 1.0) * float(uCurves - 1);
    ivec3 cell = min(ivec3(place), uCurves - 2);
    vec3 low = vec3(curveEntry(cell.r).r, curveEntry(cell.g).g, curveEntry(cell.b).b);
    vec3 high = vec3(curveEntry(cell.r + 1).r, curveEntry(cell.g + 1).g, curveEntry(cell.b + 1).b);
    c = mix(low, high, place - vec3(cell));
  }
  if (uLattice > 0) {
    vec3 place = clamp((c - uLatticeMinimum) / (uLatticeMaximum - uLatticeMinimum), 0.0, 1.0) * float(uLattice - 1);
    ivec3 cell = min(ivec3(place), uLattice - 2);
    vec3 rest = place - vec3(cell);
    // The channel furthest into the cell, and the one least far.
    ivec3 first = rest.r >= rest.g && rest.r >= rest.b ? ivec3(1, 0, 0) : rest.g >= rest.b ? ivec3(0, 1, 0) : ivec3(0, 0, 1);
    ivec3 last = rest.b <= rest.r && rest.b <= rest.g ? ivec3(0, 0, 1) : rest.g <= rest.r ? ivec3(0, 1, 0) : ivec3(1, 0, 0);
    float most = max(rest.r, max(rest.g, rest.b));
    float least = min(rest.r, min(rest.g, rest.b));
    float middle = rest.r + rest.g + rest.b - most - least;
    c = (1.0 - most) * texelFetch(tLattice, cell, 0).rgb
      + (most - middle) * texelFetch(tLattice, cell + first, 0).rgb
      + (middle - least) * texelFetch(tLattice, cell + 1 - last, 0).rgb
      + least * texelFetch(tLattice, cell + 1, 0).rgb;
  }
  return c;
}

float ditherStep(vec2 pixel) {
  return fract(52.9829189 * fract(dot(pixel, vec2(0.06711056, 0.00583715)))) - 0.5;
}
`;

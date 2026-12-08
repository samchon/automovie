/**
 * Fragment stage of the faces shade: one of two colours by the side of the
 * triangle seen.
 */
export const FRAGMENT: string = `
uniform vec3 frontColor;
uniform vec3 backColor;
#include <common>
#include <clipping_planes_pars_fragment>
void main() {
  #include <clipping_planes_fragment>
  gl_FragColor = vec4( gl_FrontFacing ? frontColor : backColor, 1.0 );
  #include <colorspace_fragment>
}
`;

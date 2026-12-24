/**
 * Copy a display-encoded frame texel for texel, with its depth, so whatever is
 * drawn over the picture afterwards is still occluded by the scene.
 */
export const BEAUTY_DISPLAY_FRAGMENT: string = /* glsl */ `
precision highp float;
uniform sampler2D tDisplay;
uniform highp sampler2D tDepth;
in vec2 vUv;
out vec4 outColor;
void main() {
  outColor = texture(tDisplay, vUv);
  gl_FragDepth = texture(tDepth, vUv).r;
}
`;

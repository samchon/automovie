/**
 * Whether the black light `i` that casts is the caster of the panel `k`
 * (`addPanelCaster`), for a loop over both: whether it lies on the panel.
 *
 * The caster and the panel go through the same matrices, so they agree to the
 * last bits, and a thousandth of a metre leaves room for a scene far from its
 * origin. Two panels that lie in one another may read either map.
 */
export const PANEL_OF_CASTER_GLSL: string = [
  "abs( dot( pointLights[ i ].position - rectAreaLights[ k ].position, normalize( rectAreaLights[ k ].halfWidth ) ) ) < length( rectAreaLights[ k ].halfWidth ) + 1e-3",
  "abs( dot( pointLights[ i ].position - rectAreaLights[ k ].position, normalize( rectAreaLights[ k ].halfHeight ) ) ) < length( rectAreaLights[ k ].halfHeight ) + 1e-3",
  "abs( dot( pointLights[ i ].position - rectAreaLights[ k ].position, normalize( cross( rectAreaLights[ k ].halfWidth, rectAreaLights[ k ].halfHeight ) ) ) ) < 1e-3",
].join(" && ");

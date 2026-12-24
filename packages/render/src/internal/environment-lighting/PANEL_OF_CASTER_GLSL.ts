/**
 * Whether the black light `i` that casts is the caster of the panel `k`
 * (`addPanelCaster`), for a loop over both.
 *
 * Both centres go through the same matrices, so they agree to the last bits, and
 * a thousandth of a metre leaves room for a scene far from its origin. What a
 * panel's map holds depends on its centre alone, so two panels closer than that
 * may read either map.
 */
export const PANEL_OF_CASTER_GLSL: string =
  "distance( rectAreaLights[ k ].position, pointLights[ i ].position ) < 1e-3";
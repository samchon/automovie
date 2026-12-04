import { checks } from "../../../../../packages/engine/src/render/test_engine_film_respond_film_color_tone_curves.test";

/**
 * The film's CPU response applies three.js r187's own `ACESFilmicToneMapping`,
 * `AgXToneMapping` and `NeutralToneMapping`, the shader functions both GPU
 * paths compile, and Khronos PBR Neutral keeps the hue of a saturated highlight
 * that ACES turns.
 *
 * The expectations were evaluated in float64 from
 * `three/src/renderers/shaders/ShaderChunk/tonemapping_pars_fragment.glsl.js`
 * at three@0.187.0, with each GLSL column-major `mat3` parsed from the chunk
 * text rather than retyped, then clamped and sRGB encoded.
 *
 * Scenarios:
 *
 * 1. At an exposure where `1.2 × 2^ev100` is 1, 18% grey, a toe shadow `[0.02,
 *    0.01, 0.005]`, a saturated ember `[4, 0.4, 0.05]` and a saturated sky
 *    `[0.1, 0.2, 6]` respond as three.js's chunk gives under `acesFilmic`,
 *    `agx` and `neutral`.
 * 2. Decoded back to linear light, `neutral` keeps the opponent hue of the ember
 *    and the sky within 1e-9°, while `acesFilmic` turns each by more than 10°.
 */
export function test_engine_film_respond_film_color_tone_curves(): void {
  for (const [, verify] of checks) verify();
}

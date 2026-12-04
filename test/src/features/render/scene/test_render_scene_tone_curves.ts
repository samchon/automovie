import { checks } from "../../../../../packages/render/src/scene/test_render_scene_tone_curves.test";

/**
 * Both GPU paths draw each tone curve with three.js's own shader function: the
 * compiled-scene pass through the renderer's tone-mapping constant, and the
 * film's final pass through three.js's tone-mapping chunk compiled into its
 * program.
 *
 * Scenarios:
 *
 * 1. The compiled-scene pass draws a scene without an environment under the
 *    delivery's `NoToneMapping`, `ACESFilmicToneMapping`, `AgXToneMapping` and
 *    `NeutralToneMapping` for `none`, `acesFilmic`, `agx` and `neutral`, and a
 *    scene whose environment names the curve under the same four.
 * 2. The film stage's final pass draws with `uCurve` 0, 1, 2 and 3 for the four
 *    curves, with the chunk's `toneMappingExposure` held at 1.
 * 3. The final program contains three.js's `tonemapping_pars_fragment` verbatim,
 *    and its `uCurve` branches 1, 2 and 3 call `ACESFilmicToneMapping`,
 *    `AgXToneMapping` and `NeutralToneMapping`.
 */
export function test_render_scene_tone_curves(): void {
  for (const [, verify] of checks) verify();
}

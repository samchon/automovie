import { checks as engineChecks } from "../../../../../packages/engine/src/render/test_render_scene_texture_binding_asset.test";
import { checks as renderChecks } from "../../../../../packages/render/src/scene/test_render_scene_texture_binding_asset.test";

/**
 * Engine's binding owner reads one asset identity from both binding forms and
 * normalizes shorthand once per slot, and Render's material build hands its
 * texture resolver only the canonical reference.
 *
 * Scenarios:
 *
 * 1. A bare id is its own asset and a structured binding names its asset.
 * 2. Color and data slots normalize the same bare id to UV0 in their own color
 *    space, while an explicit reference is returned as the same object.
 * 3. A material build resolves bare base-color and normal ids as references in
 *    sRGB and linear, and passes a structured emissive reference unchanged.
 */
export function test_render_scene_texture_binding_asset(): void {
  for (const [, verify] of [...engineChecks, ...renderChecks]) verify();
}

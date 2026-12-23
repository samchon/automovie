import type { AutoMovieBuiltinTexturePurpose } from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/material/IAutoMovieRenderMaterialShaderSource";
import { SHADER_BINDINGS } from "./SHADER_BINDINGS";
import { TEXTURE_PURPOSES } from "./TEXTURE_PURPOSES";
import { readMaterialShaderPatches } from "./readMaterialShaderPatches";

/**
 * List the textures the effects on a material read, with what each is for.
 *
 * They are the textures an effect named itself, those in the uniform cells its
 * patch states and those in the cells the compiled program got from it, also
 * inside arrays and structures. A uniform's name says what its texture is for.
 * The attachment of a render target is left out, since targets are reported on
 * their own.
 *
 * @param material The material.
 * @param renderer The renderer whose compiled programs are read.
 */
export function listEffectTextures(
  material: THREE.Material,
  renderer: object,
): (readonly [AutoMovieBuiltinTexturePurpose, THREE.Texture])[] {
  const found: Map<THREE.Texture, AutoMovieBuiltinTexturePurpose> = new Map();
  for (const value of Object.values(material))
    if (value instanceof THREE.Texture) {
      const purpose: AutoMovieBuiltinTexturePurpose | undefined =
        TEXTURE_PURPOSES.get(value);
      if (purpose !== undefined) found.set(value, purpose);
    }
  for (const patch of readMaterialShaderPatches(material))
    for (const [name, cell] of Object.entries(patch.uniforms ?? {}))
      collect(name, cell.value);
  for (const binding of SHADER_BINDINGS.get(material) ?? []) {
    const uniforms: IAutoMovieRenderMaterialShaderSource["uniforms"] | undefined =
      binding.uniforms.deref();
    const host: object | undefined = binding.renderer.deref();
    if (uniforms === undefined || host !== renderer) continue;
    for (const name of binding.added) collect(name, uniforms[name]?.value);
  }
  return [...found].map(
    ([texture, purpose]: [THREE.Texture, AutoMovieBuiltinTexturePurpose]): readonly [
      AutoMovieBuiltinTexturePurpose,
      THREE.Texture,
    ] => [purpose, texture],
  );

  function collect(name: string, value: unknown): void {
    if (value instanceof THREE.Texture) {
      if (!value.isRenderTargetTexture && !found.has(value))
        found.set(value, name);
    } else if (Array.isArray(value))
      for (const item of value) collect(name, item);
    else if (
      typeof value === "object" &&
      value !== null &&
      Object.getPrototypeOf(value) === Object.prototype
    )
      for (const item of Object.values(value)) collect(name, item);
  }
}

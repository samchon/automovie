import type {
  AutoMovieTextureBinding,
  IAutoMovieMaterial,
} from "@automovie/interface";

import type { IMaterialInput } from "./IMaterialInput";
import { MATERIAL_INPUTS } from "./MATERIAL_INPUTS";

/**
 * Every texture binding one material declares, in the order of
 * `MATERIAL_INPUTS`, nulls dropped.
 */
export function materialTextureBindings(
  material: IAutoMovieMaterial,
): AutoMovieTextureBinding[] {
  const bindings: AutoMovieTextureBinding[] = [];
  function append<Key extends keyof IAutoMovieMaterial>(key: Key): void {
    const input: IMaterialInput<IAutoMovieMaterial[Key]> = MATERIAL_INPUTS[key];
    const value: IAutoMovieMaterial[Key] = material[key];
    if (value === undefined || value === null) return;
    for (const binding of input.textures?.(value) ?? [])
      if (binding !== null && binding !== undefined) bindings.push(binding);
  }
  for (const key of Object.keys(MATERIAL_INPUTS))
    append(key as keyof IAutoMovieMaterial);
  return bindings;
}

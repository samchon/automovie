import { AutoMovieGeometryGarment } from "@automovie/geometry";
import type { IAutoMovieErrorBase, IAutoMovieModel, IAutoMovieResult } from "@automovie/interface";

/**
 * Assemble the model to publish. A failed fit can still carry a model for
 * inspection. Leave it out and do not paint a skin that cannot be shown.
 * The fitted scene includes its wearer. Take only the declared cloth from
 * it, since the appearance supplies its own body, rig and materials.
 */
export function finishPerson(
  id: string,
  layers: readonly { readonly id: string }[],
  scene: IAutoMovieResult<IAutoMovieModel | null, IAutoMovieErrorBase, unknown>,
  paint: () => IAutoMovieResult<{ readonly model: IAutoMovieModel } | null, IAutoMovieErrorBase, unknown>,
): { readonly errors: readonly IAutoMovieErrorBase[] } & (
  | { readonly value: null; readonly stage: "scene" | "appearance" }
  | { readonly value: IAutoMovieModel }
) {
  const errors: IAutoMovieErrorBase[] = [...(scene.warnings ?? [])];
  if (!scene.success) errors.push(...scene.errors);
  if (!scene.success || scene.value === null) return { value: null, stage: "scene", errors };
  const dressed = scene.value;
  const wanted = new Map<string, string>();
  for (const { id: layer } of layers)
    if (!wanted.has(layer)) wanted.set(layer, AutoMovieGeometryGarment.namePart(layer));
  const missing = new Set(wanted.values());
  const found = new Map<string, (typeof dressed.parts)[number]>();
  if (missing.size)
    for (const part of dressed.parts) {
      const name = part.id;
      if (missing.delete(name)) found.set(name, part);
      if (!missing.size) break;
    }
  const cloth = layers.map(({ id: layer }) => {
    const part = found.get(wanted.get(layer)!);
    if (!part) throw new Error(`${id} is missing the fitted ${layer}.`);
    return part;
  });
  const appearance = paint();
  if (appearance.warnings) errors.push(...appearance.warnings);
  if (!appearance.success) errors.push(...appearance.errors);
  if (!appearance.success || appearance.value === null) return { value: null, stage: "appearance", errors };
  const { model } = appearance.value;
  return { value: { ...model, parts: [...model.parts, ...cloth] }, errors };
}

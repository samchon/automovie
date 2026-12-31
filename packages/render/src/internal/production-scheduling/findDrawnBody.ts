import type { Object3D } from "three";

import type { IAutoMovieRenderFilmProduction } from "../../film/IAutoMovieRenderFilmProduction";

/** Find the staged body whose model holds an object, or `null` where none does. */
export function findDrawnBody(
  models: Readonly<Record<string, IAutoMovieRenderFilmProduction.IStagedBody>>,
  object: Object3D,
): { readonly id: string; readonly model: IAutoMovieRenderFilmProduction.IStagedBody } | null {
  const above: Set<Object3D> = new Set();
  for (let at: Object3D | null = object; at !== null; at = at.parent) above.add(at);
  for (const [id, model] of Object.entries(models))
    if (model.object !== undefined && above.has(model.object)) return { id, model };
  return null;
}

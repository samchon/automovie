import type { IAutoMovieModel, IAutoMovieModelOutput } from "@automovie/interface";

/**
 * Read how deep two parts of a model, by id, may lie in each other, metres.
 *
 * The deepest fit that names both counts, and 0 where none does. A part that nobody
 * sees, being of a clear material or the place of a stream, may lie anywhere: `Infinity`.
 */
export function readModelFits(
  model: Pick<IAutoMovieModel, "parts" | "materials" | "fits" | "outputs">,
): (first: string, second: string) => number {
  const outputs: readonly IAutoMovieModelOutput[] = model.outputs ?? [];
  const clear: ReadonlySet<string> = new Set(model.materials
    .filter(({ id, opacity }) => opacity === 0 &&
      !outputs.some(({ to }) => to.type === "material" && to.material === id && to.property === "opacity"))
    .map(({ id }) => id));
  const unseen: ReadonlySet<string> = new Set([
    ...model.parts.filter(({ material }) => material !== null && clear.has(material)).map(({ id }) => id),
    ...outputs.flatMap(({ to }) => (to.type === "stream" ? [to.part] : [])),
  ]);
  return (first, second): number => {
    if (unseen.has(first) || unseen.has(second)) return Infinity;
    let depth: number = 0;
    for (const fit of model.fits ?? [])
      if (fit.depth > depth && fit.parts.includes(first) && fit.parts.includes(second)) depth = fit.depth;
    return depth;
  };
}

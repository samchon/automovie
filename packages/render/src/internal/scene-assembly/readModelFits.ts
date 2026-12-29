import type {
  IAutoMovieModel,
  IAutoMovieModelOutput,
} from "@automovie/interface";

import type { IAutoMovieRenderDrawingGroup } from "../../scene/mesh/IAutoMovieRenderDrawingGroup";

/**
 * Read how deep two parts of a model, by id, may lie in each other, metres.
 *
 * The deepest fit that names both counts, and 0 where none does. Two parts that a fit joins
 * without a depth may lie anywhere: `Infinity`. So may a part that nobody sees, being of a
 * clear material or the place of a stream, or two disjoint drawing chunks belonging to the
 * same logical occurrence (#8822).
 */
export function readModelFits(
  model: Pick<IAutoMovieModel, "parts" | "materials" | "fits" | "outputs">,
  drawingGroups?: readonly IAutoMovieRenderDrawingGroup[],
): (first: string, second: string) => number {
  const outputs: readonly IAutoMovieModelOutput[] = model.outputs ?? [];
  const clear: ReadonlySet<string> = new Set(model.materials
    .filter(({ id, opacity }) => opacity === 0 &&
      !outputs.some(({ to }) => to.type === "material" && to.material === id && to.property === "opacity"))
    .map(({ id }) => id));
  const unseen: ReadonlySet<string> = new Set([
    ...model.parts.filter(({ material }) => material !== null && clear.has(material)).map((
      { id },
    ) => id),
    ...outputs.flatMap(({ to }) => (to.type === "stream" ? [to.part] : [])),
  ]);
  const occurrenceByPart: ReadonlyMap<string, string> | undefined =
    drawingGroups !== undefined && drawingGroups.length > 0
      ? new Map(
          drawingGroups.map((g): [string, string] => [
            g.partId,
            JSON.stringify(g.occurrence),
          ]),
        )
      : undefined;
  return (first, second): number => {
    if (unseen.has(first) || unseen.has(second)) return Infinity;
    let depth: number = 0;
    // A fit says how two parts lie, and nothing of a part alone.
    if (first === second) return depth;
    if (occurrenceByPart !== undefined) {
      const occFirst: string | undefined = occurrenceByPart.get(first);
      if (occFirst !== undefined && occFirst === occurrenceByPart.get(second))
        return Infinity;
    }
    for (const { parts, depth: stated = Infinity } of model.fits ?? [])
      if (stated > depth && parts.includes(first) && parts.includes(second))
        depth = stated;
    return depth;
  };
}

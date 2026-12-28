import type {
  IAutoMovieProductionReader,
  IAutoMovieSequenceDisplay,
} from "@automovie/interface";

/** Resolve each staged play and clip once for this mounted edit. */
export function listStagedPlays(
  production: Pick<IAutoMovieProductionReader, "layout" | "staging">,
  layout: IAutoMovieSequenceDisplay = production.layout,
): ReadonlyMap<string, Staged> {
  const plays: Map<string, Staged> = new Map();
  function include({ type, entryId }: Pick<IAutoMovieSequenceDisplay["entries"][number], "type" | "entryId">): void {
    if (type !== "play") return;
    const result = production.staging(entryId);
    if (result.success) plays.set(entryId, result);
  }
  for (const entry of layout.entries) include(entry);
  for (const layer of layout.layers ?? [])
    for (const clip of layer.clips) include(clip);
  return plays;
}

type Staged = Extract<ReturnType<IAutoMovieProductionReader["staging"]>, { success: true }>;

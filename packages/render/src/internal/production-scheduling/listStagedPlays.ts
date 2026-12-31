import type {
  IAutoMovieProductionReader,
  IAutoMovieSequenceDisplay,
} from "@automovie/interface";

/** Resolve each staged play and clip once for this mounted edit. */
export function listStagedPlays(
  production: Pick<IAutoMovieProductionReader, "layout" | "staging">,
  layout: IAutoMovieSequenceDisplay = production.layout,
): ReadonlyMap<string, Staged> & { read(entryId: string): Staging } {
  const plays: Map<string, Staged> = new Map();
  const refused = new Map<string, Extract<Staging, { success: false }>>();
  function include({ type, entryId }: Pick<IAutoMovieSequenceDisplay["entries"][number], "type" | "entryId">): void {
    if (type !== "play" || plays.has(entryId) || refused.has(entryId)) return;
    const result = production.staging(entryId);
    if (result.success) plays.set(entryId, result);
    else refused.set(entryId, result);
  }
  for (const entry of layout.entries) include(entry);
  for (const layer of layout.layers ?? [])
    for (const clip of layer.clips) include(clip);
  // Only drawable plays participate in placement. A diagnostic that asks
  // about another play must see the same refusal the mount received.
  return Object.assign(plays, {
    read: (entryId: string): Staging =>
      plays.get(entryId) ?? refused.get(entryId) ?? production.staging(entryId),
  });
}

type Staging = ReturnType<IAutoMovieProductionReader["staging"]>;
type Staged = Extract<Staging, { success: true }>;

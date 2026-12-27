import type {
  IAutoMovieProductionReader,
  IAutoMovieSequenceDisplay,
} from "@automovie/interface";

/** List the entry ids of the plays and clips whose scene names a staging, in the order of the edit. */
export function listStagedPlays(
  production: Pick<IAutoMovieProductionReader, "layout" | "staging">,
  layout: IAutoMovieSequenceDisplay = production.layout,
): readonly string[] {
  const { entries, layers = [] }: IAutoMovieSequenceDisplay = layout;
  return [...entries, ...layers.flatMap(({ clips }) => clips)]
    .filter(({ type, entryId }): boolean => type === "play" && production.staging(entryId).success)
    .map(({ entryId }): string => entryId);
}

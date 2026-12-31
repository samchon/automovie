import type * as Archetypes from "@automovie/archetypes";

/** The drafting call of the garment namespace that the loaded revision publishes. */
export interface IGarmentApi {
  /** Draft the garment with the revision whose workload is measured. */
  readonly draft: typeof Archetypes.AutoMovieArchetypeGarmentDraft.draft;
}

import type { IAutoMovieSemanticMaskEntry } from "@automovie/interface";

/** What drawing a mask looks up in its entries. */
export interface IMaskIndex {
  /** The entry that each declared node belongs to. */
  readonly byNode: ReadonlyMap<string, IAutoMovieSemanticMaskEntry>;

  /** The entries that hold a slot, under the id of their owner, by slot. */
  readonly members: ReadonlyMap<
    string,
    ReadonlyMap<number, IAutoMovieSemanticMaskEntry>
  >;

  /** The entries that claim an object of their own, in the mask's order. */
  readonly claiming: readonly IAutoMovieSemanticMaskEntry[];
}

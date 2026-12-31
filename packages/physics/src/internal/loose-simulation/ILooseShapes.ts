import type { ILooseFacet } from "./ILooseFacet";
import type { ILooseMeshShape } from "./ILooseMeshShape";
import type { ILooseSheet } from "./ILooseSheet";

/** Rest shapes of sheets and volumes that later seconds and spans of a request read again. */
export interface ILooseShapes {
  /** The declared form of each sheet whose shape has changed, laid once since nothing of it changes. */
  readonly laid: Map<ILooseSheet, ILooseShapes.ILaid>;

  /** The declared form of each sheet with its folds at the clamps of the points that were held last. */
  readonly clamped: Map<ILooseSheet, { readonly held: readonly boolean[]; readonly sheet: ILooseSheet }>;

  /**
   * The shape that was made last, with the list of rest places that it is of and what was held then. Behind a change the
   * places stay the same list.
   */
  last: { readonly now: Float64Array; readonly led: readonly boolean[]; readonly shape: ILooseMeshShape } | null;
}
export namespace ILooseShapes {
  /** What a sheet is before its shape changes. */
  export interface ILaid {
    readonly facets: readonly ILooseFacet[];

    /** The angle at rest of each fold, by its points. */
    readonly angles: ReadonlyMap<string, number>;
  }
}

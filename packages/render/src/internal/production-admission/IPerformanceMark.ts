import type { IAutoMovieRenderFilmProduction } from "../../film/IAutoMovieRenderFilmProduction";

/** One kind of mark drawn from a film's performance. */
export interface IPerformanceMark {
  /** The kind its marks carry. */
  readonly kind: string;

  /** The reader that makes them. */
  readonly reader: "skeleton" | "contact" | "support";

  /** The member of the performance the kind exists with. */
  readonly needs?: keyof NonNullable<
    IAutoMovieRenderFilmProduction["performance"]
  >;
}

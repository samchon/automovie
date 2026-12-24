import type {
  IAutoMovieRenderSoftPropFrame,
  IAutoMovieSubjectBox,
  IAutoMovieSurfaceDetail,
} from "@automovie/interface";

/**
 * The surfaces of a film that are drawn at several levels, and the rule that
 * chooses among them.
 */
export interface IAutoMovieRenderSurfaces {
  /** Limits of the choice. */
  readonly detail: IAutoMovieSurfaceDetail;

  /**
   * Production seconds from one choice of the levels to the next, counted from
   * the start of each play. A level holds between two choices, so for an interval
   * longer than `detail.lookahead`, or none, the lookahead is taken and named.
   */
  readonly interval: number;

  /**
   * The surfaces of one play by its entry id, read when it is first shown.
   * `AutoMovieRenderSurface.level` makes a level from recorded surfaces.
   */
  readonly sources: (
    entryId: string,
  ) => readonly IAutoMovieRenderSurfaces.ISource[];
}
export namespace IAutoMovieRenderSurfaces {
  /** One surface, or several that share a level, such as a flag, a rope or an outfit. */
  export interface ISource {
    /** Unique among the sources of the play. */
    readonly id: string;

    /**
     * From the finest to the coarsest. A source with one level is always drawn as
     * it is.
     */
    readonly levels: readonly IAutoMovieRenderSurfaces.ILevel[];

    /**
     * World box of the finest level at a second of the play's performance clock,
     * which a choice reads without a surface being drawn. Null: nothing is shown.
     */
    readonly bounds: (
      filmSecond: number,
      tell: IAutoMovieRenderSurfaces.ITell,
    ) => IAutoMovieSubjectBox | null;
  }

  /** One level of a source. */
  export interface ILevel extends IAutoMovieSurfaceDetail.ILevel {
    /**
     * Prepare the surfaces at this level. Called once, when the level is first
     * shown. What it tells holds for the whole play.
     */
    readonly open: (
      tell: IAutoMovieRenderSurfaces.ITell,
    ) => IAutoMovieRenderSurfaces.IRead;
  }

  /** Reads the surfaces at a second of the play's performance clock. */
  export type IRead = (
    filmSecond: number,
    tell: IAutoMovieRenderSurfaces.ITell,
  ) => readonly IAutoMovieRenderSoftPropFrame[];

  /** Takes what is not drawn, or drawn otherwise than it was asked for. */
  export type ITell = (fault: IAutoMovieRenderSurfaces.IFault) => void;

  /** What is wrong with one surface, while the rest is drawn. */
  export interface IFault {
    /** Stable name of the kind of fault, such as `surface-undrawn`. */
    readonly code: string;

    /** The surface or the source. */
    readonly about: string;

    /** What was asked for, and what is drawn instead. */
    readonly message: string;

    /** A warning names a picture that is only less exact. Default error. */
    readonly category?: "error" | "warning";
  }
}

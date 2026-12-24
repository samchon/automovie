import type {
  IAutoMovieModel,
  IAutoMovieModelProducts,
  IAutoMovieResolvedRig,
  IAutoMovieRestFrame,
  IAutoMovieSkeleton,
} from "@automovie/interface";

/** The body of a staging that a drawn model shows. */
export interface IAutoMovieRenderBody {
  /** Its rig, from the same declaration as the model. */
  readonly rig: IAutoMovieResolvedRig;

  /**
   * Its joints, for the parts that ride them and for the shapes that follow them.
   * Absent, no part rides a joint without a node of its own.
   */
  readonly joints?: readonly Pick<IAutoMovieModelProducts.IJoint, "id" | "parts" | "axes">[];

  /**
   * What the rest of a joint is in clinical angles, by its id. A joint that is not
   * listed rests at 0.
   */
  readonly rests?: Readonly<Record<string, IAutoMovieRestFrame | undefined>>;

  /**
   * The skeleton of its skin. Absent, a skin is drawn without its contacts and
   * correctives and no channel moves a helper, and the object of the model carries the
   * fault `skeleton-missing`.
   */
  readonly skeleton?: Pick<IAutoMovieSkeleton, "id" | "bones" | "helpers" | "drivers" | "floors">;
}

/** What stands in for a drawn model. */
export namespace IAutoMovieRenderBody {
  /** The solids of a rig as a model at rest, with the joints that carry its parts. */
  export interface ISolids {
    /** One part for each solid, with the id of the solid. */
    readonly model: IAutoMovieModel;

    /** One joint for each link, with the id of the link. */
    readonly joints: NonNullable<IAutoMovieRenderBody["joints"]>;
  }
}

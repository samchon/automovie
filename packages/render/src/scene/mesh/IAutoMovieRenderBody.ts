import type {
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
   * correctives, and the object of the model carries the fault `skeleton-missing`.
   */
  readonly skeleton?: Pick<IAutoMovieSkeleton, "id" | "bones" | "helpers">;
}

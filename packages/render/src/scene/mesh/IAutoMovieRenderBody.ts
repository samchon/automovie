import type {
  IAutoMovieCompiledModel,
  IAutoMovieModel,
  IAutoMovieModelProducts,
  IAutoMovieResolvedRig,
} from "@automovie/interface";

/** The body of a staging that a drawn model shows. */
export interface IAutoMovieRenderBody {
  /**
   * The rig that the staging moves. The model may have more links than it, and the ones with
   * the same id are the same.
   */
  readonly rig: IAutoMovieResolvedRig;

  /**
   * The parts that its links carry, by the id of the link. Absent, no part rides a link
   * without a node of its own.
   */
  readonly joints?: readonly Pick<IAutoMovieModelProducts.IJoint, "id" | "parts">[];

  /**
   * Compiled drawn-only webs spanning moving links, as published by
   * `compiler.model.product(source, { type: "webs" })` (#8841).
   *
   * Each web part is marked collision-intangible and updated in place on each
   * pose write for only the strips whose anchor links changed transform.
   */
  readonly webs?: readonly IAutoMovieCompiledModel.IWeb[];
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

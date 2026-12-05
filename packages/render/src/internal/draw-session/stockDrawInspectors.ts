import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";

/** The mounted film adapter registers its exact-time stock observer here. */
export const stockDrawInspectors: WeakMap<
  IAutoMovieRenderDrawScene,
  NonNullable<IAutoMovieRenderDrawScene["inspectPlaced"]>
> = new WeakMap();

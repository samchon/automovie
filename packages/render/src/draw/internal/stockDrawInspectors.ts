import type { IAutoMovieRenderDrawScene } from "../IAutoMovieRenderDrawScene";

/** The mounted film adapter registers its exact-time stock observer here. */
export const stockDrawInspectors: WeakMap<
  IAutoMovieRenderDrawScene,
  NonNullable<IAutoMovieRenderDrawScene["inspectPlaced"]>
> = new WeakMap();

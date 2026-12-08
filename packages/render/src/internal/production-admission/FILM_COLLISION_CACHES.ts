import type { IAutoMovieRenderFilmProduction } from "../../film/IAutoMovieRenderFilmProduction";
import type { IFilmProductionCollisionCache } from "./IFilmProductionCollisionCache";

/** Collision caches owned by each mounted film production. */
export const FILM_COLLISION_CACHES: WeakMap<
  IAutoMovieRenderFilmProduction<unknown>,
  IFilmProductionCollisionCache
> = new WeakMap();

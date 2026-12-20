import type { IAutoMovieFilmView } from "@automovie/interface";

import type { IAutoMovieRenderModelObject } from "../mesh/IAutoMovieRenderModelObject";

/** Mount the compiler's opening picture on the matching placement objects. */
export interface IAutoMovieRenderPrepareFlamesProps {
  view: Pick<IAutoMovieFilmView, "shotId" | "flames">;
  resolveNode: (node: string) => IAutoMovieRenderModelObject | undefined;
}

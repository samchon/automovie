import type { AutoMovieGeometryMetaball } from "@automovie/geometry";
/** Keep each accepted field's gradients with its six residuals per probe. */
export interface IMetaballEvaluation {
  values: number[];
  surfaces: AutoMovieGeometryMetaball.ISample[];
}

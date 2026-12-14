import type { AutoMovieCoreMetaball } from "@automovie/core";

/** Keep each accepted field's gradients with its six residuals per probe. */
export interface IMetaballEvaluation {
  values: number[];
  surfaces: AutoMovieCoreMetaball.ISample[];
}

import type { IHumanBodyFitMeritEvaluation } from "./IHumanBodyFitMeritEvaluation";
import type { IHumanBodyFitMeritMisses } from "../../internal/body-fit/IHumanBodyFitMeritMisses";

/*
 * The merit of a fit.
 */
export interface IHumanBodyFitMeritMerit {
  /*
   * The iterate's actual reading, misses, selected supports and merit terms.
   */
  evaluate(x: Float64Array): IHumanBodyFitMeritEvaluation;

  /*
   * Whether every actual miss holds to its existing physical or numerical
   * bound, with physical point radii receiving no extra distance allowance.
   */
  holds(misses: IHumanBodyFitMeritMisses): boolean;
}

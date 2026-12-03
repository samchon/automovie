import {
  AutoMovieEngineRenderMeasure,
  AutoMovieEngineRenderSemanticMask,
} from "@automovie/engine";
import {
  IAutoMovieRenderInventory,
  type IAutoMovieRenderSubject,
} from "@automovie/interface";

/**
 * Derive a semantic mask and measure its exact subject without changing the
 * caller's records.
 */
export function measureRenderBudgetSubject(
  subject: IAutoMovieRenderSubject,
): IAutoMovieRenderInventory {
  return AutoMovieEngineRenderMeasure.measureAutoMovieRenderInventory({
    subject,
    mask: AutoMovieEngineRenderSemanticMask.deriveAutoMovieSemanticMask(
      subject,
    ),
  });
}

import type { IAutoMovieRenderCost } from "../../renderBudgetPreflight/IAutoMovieRenderCost";

/** Measures the work of one picture over any number of drawings. */
export interface IRenderMeter {
  /** Count from here on. */
  readonly start: () => void;

  /** Stop counting and give the renderer back as it was. */
  readonly stop: () => void;

  /** What was counted between them, and what the context holds now. */
  readonly costs: () => IAutoMovieRenderCost[];
}

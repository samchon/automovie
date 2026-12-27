import type { IAutoMovieRenderCost } from "../../renderBudgetPreflight/IAutoMovieRenderCost";

/** Measures the work of one picture over any number of drawings. */
export interface IRenderMeter {
  /** Count from here on. */
  readonly start: () => void;

  /** Stop counting and give the renderer back as it was. */
  readonly stop: () => void;

  /**
   * What was counted between them, and what the context holds now.
   *
   * @param explains Whether a cost of that value names its owners, which walks the
   *   scene; absent, every cost does.
   */
  readonly costs: (
    explains?: (name: string, value: number | null) => boolean,
  ) => IAutoMovieRenderCost[];
}

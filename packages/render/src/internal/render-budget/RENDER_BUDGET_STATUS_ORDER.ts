import type { IAutoMovieRenderBudgetAssessment } from "@automovie/interface";

/**
 * Each budget status's rank, worst last: within, incomplete, not run, over.
 */
export const RENDER_BUDGET_STATUS_ORDER: Readonly<
  Record<IAutoMovieRenderBudgetAssessment["status"], number>
> = { within: 0, incomplete: 1, "not-run": 2, over: 3 };

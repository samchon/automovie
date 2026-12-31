import type { IAutoMovieModel } from "@automovie/interface";

import { describeFindings } from "../stage/previewFindings";
import type { FigureWork } from "./FigureWork";
import type { IFigure } from "./IPerson";
import { describeFigure } from "./describeFigure";
import { preparePersonStages } from "./preparePerson";

export interface IBuiltFigure {
  model: IAutoMovieModel | null;
  findings: string;
}

/** Construct, fit and paint a single person. A failed fit never reaches the canvas. */
export function* buildFigure(figure: IFigure, work: FigureWork): Generator<void, IBuiltFigure> {
  let built: IBuiltFigure;
  try {
    const result = yield* preparePersonStages(
      { id: "figure", sex: figure.sex, ...describeFigure(figure) },
      (event, close) => work.observe(event, close),
    );
    if (result.failed) work.failedAt = result.failed.stage;
    built = { model: result.value, findings: describeFindings(result.errors).text };
  } catch (error) {
    work.failedAt = "exception";
    built = { model: null, findings: error instanceof Error ? error.message : "The browser could not build this person." };
  }
  // Process edits queued during the last SDK call before preparing a display or publishing a failure.
  yield;
  return built;
}

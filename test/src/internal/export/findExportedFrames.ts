import type {
  IAutoMovieExportOutcome,
  IAutoMovieExportReport,
} from "@automovie/interface";
import assert from "node:assert/strict";

import type { IPlayedModel } from "./IPlayedModel";

/** Find in a report the pointer of the node that each frame of a moving model became, in their order. */
export function findExportedFrames(
  report: IAutoMovieExportReport,
  { model, frames }: Pick<IPlayedModel, "model" | "frames">,
): string[] {
  const feature: IAutoMovieExportOutcome["feature"] = model.rig
    ? "hierarchy"
    : "geometry";
  const kind: string = model.rig ? "joint" : "part";
  return frames.map((id: string): string => {
    const outcome: IAutoMovieExportOutcome | undefined = report.outcomes.find((
      item: IAutoMovieExportOutcome,
    ): boolean =>
      item.feature === feature && item.source.at(-2) === kind && item.source.at(-1) === id);
    assert.ok(outcome?.destination, `The report does not say where ${kind} ${id} went.`);
    return outcome.destination.pointer;
  });
}

import type {
  IAutoMovieExportOutcome,
  IAutoMovieExportReport,
} from "@automovie/interface";
import assert from "node:assert/strict";

import type { drawPlayed } from "./drawPlayed";

/**
 * Find in a report the pointer of the node that each frame of a played body became, in their
 * order. Other subjects of the file may have frames of the same names.
 */
export function findExportedFrames(
  report: IAutoMovieExportReport,
  { model, frames, performance }: Pick<drawPlayed.IDrawn, "model" | "frames" | "performance">,
): string[] {
  const { body }: typeof performance.subjects[number] = performance.subjects[0]!;
  const feature: IAutoMovieExportOutcome["feature"] = model.rig
    ? "hierarchy"
    : "geometry";
  const kind: string = model.rig ? "joint" : "part";
  return frames.map((id: string): string => {
    const outcome: IAutoMovieExportOutcome | undefined = report.outcomes.find((
      item: IAutoMovieExportOutcome,
    ): boolean =>
      item.feature === feature && item.source.at(-3) === body && item.source.at(-2) === kind && item.source.at(-1) === id);
    assert.ok(outcome?.destination, `The report does not say where ${kind} ${id} of ${body} went.`);
    return outcome.destination.pointer;
  });
}

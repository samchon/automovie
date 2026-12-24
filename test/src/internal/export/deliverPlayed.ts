import { AutoMovieExport } from "@automovie/exchange";
import type {
  IAutoMovieExportFile,
  IAutoMovieExportOutcome,
  IAutoMovieExportSource,
} from "@automovie/interface";
import assert from "node:assert/strict";

import { deliverExport } from "../../fixtures/e2e-template-sdk/internal/deliverExport";
import type { IPlayedModel } from "./IPlayedModel";
import { playedFrames } from "./playedFrames";

/**
 * Write a moving model and find in the report where each of its frames went.
 *
 * @param bound Largest distance in metres of any point of the skin from the source.
 * @returns The files, and the pointer of the node of each bone or part in the
 *   order of `playedFrames`.
 */
export async function deliverPlayed(
  { model }: IPlayedModel,
  clip: IAutoMovieExportSource.IClip,
  bound: number,
  format: "glb" | "gltf",
  recipient: string,
): Promise<{ readonly files: readonly IAutoMovieExportFile[]; readonly pointers: readonly string[] }> {
  const { files, report } = await deliverExport(
    AutoMovieExport.model({
      model, clips: [clip], format, recipient,
      request: { surfaceTolerance: bound },
    }),
  );
  const feature: IAutoMovieExportOutcome["feature"] = model.skeleton
    ? "hierarchy"
    : "geometry";
  const kind: string = model.skeleton ? "joint" : "part";
  const pointers: string[] = playedFrames(model).map((id: string): string => {
    const outcome: IAutoMovieExportOutcome | undefined = report.outcomes.find((
      item: IAutoMovieExportOutcome,
    ): boolean =>
      item.feature === feature && item.source.at(-2) === kind && item.source.at(-1) === id);
    assert.ok(outcome?.destination, `The report does not say where ${kind} ${id} went.`);
    return outcome.destination.pointer;
  });
  return { files, pointers };
}

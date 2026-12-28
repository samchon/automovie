import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import type { IMutableCoverage } from "./IMutableCoverage";
import type { IMutableEpisode } from "./IMutableEpisode";
import type { IOpenScope } from "./IOpenScope";
import { appendCoverage } from "./appendCoverage";
import { appendEpisodes } from "./appendEpisodes";

/**
 * Join one more sample to the ranges and episodes that are still open.
 *
 * An episode or range that goes on is the same object, with its end, its worst
 * witness and its count advanced. Any other one starts at this sample and is added
 * to `output`.
 *
 * @param packet What was observed at the sample.
 * @param previous The open scope that the sample continues, or undefined where
 *   nothing leads from an earlier sample to this one.
 * @param output Lists that collect what starts here.
 * @returns The scope that a next sample can continue.
 */
export function extendInspectionEpisodes(
  packet: IAutoMovieInspectionDiagnostics,
  previous: IOpenScope | undefined,
  output: {
    readonly coverage: IMutableCoverage[];
    readonly episodes: IMutableEpisode[];
  } = { coverage: [], episodes: [] },
): IOpenScope {
  const coverage: Map<string, IMutableCoverage> = appendCoverage(
    packet,
    previous,
    output.coverage,
  );
  return {
    packet,
    shotClock: previous?.shotClock ?? packet.time,
    coverage,
    ...appendEpisodes(packet, coverage, previous, output.episodes),
  };
}

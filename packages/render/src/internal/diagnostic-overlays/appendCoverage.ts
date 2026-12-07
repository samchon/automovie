import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import type { IMutableCoverage } from "./IMutableCoverage";
import type { IOpenScope } from "./IOpenScope";
import { createInspectionMarkCoverageKey } from "./createInspectionMarkCoverageKey";
import { sameCoverage } from "./sameCoverage";

/**
 * Extend matching coverage rows or start new ranges at the current sample.
 */
export function appendCoverage(
  packet: IAutoMovieInspectionDiagnostics,
  adjacent: IOpenScope | undefined,
  output: IMutableCoverage[],
): Map<string, IMutableCoverage> {
  const current: Map<string, IMutableCoverage> = new Map();
  for (const row of packet.coverage) {
    const key: string = createInspectionMarkCoverageKey(row);
    if (current.has(key))
      throw new Error(
        "Inspection sample has duplicate coverage for one obligation.",
      );

    const previous: IMutableCoverage | undefined = adjacent?.coverage.get(key);
    if (previous !== undefined && sameCoverage(previous.coverage, row)) {
      previous.last = packet.time;
      ++previous.samples;
      current.set(key, previous);
      continue;
    }

    const range: IMutableCoverage = {
      scope: packet.scope,
      first: packet.time,
      last: packet.time,
      samples: 1,
      sampledShotClock: true,
      coverage: row,
    };
    output.push(range);
    current.set(key, range);
  }
  return current;
}

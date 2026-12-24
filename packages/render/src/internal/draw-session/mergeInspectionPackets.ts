import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

/**
 * Join what several observations of one placed sample found.
 *
 * The first packet names the scope and the model, since all of them read one
 * placement. No packet at all gives none.
 *
 * @throws {Error} If two observations answer for one check and key.
 */
export function mergeInspectionPackets(
  packets: readonly IAutoMovieInspectionDiagnostics[],
): IAutoMovieInspectionDiagnostics | undefined {
  const first: IAutoMovieInspectionDiagnostics | undefined = packets[0];
  if (first === undefined || packets.length === 1) return first;
  const coverage: IAutoMovieInspectionDiagnostics.ICoverage[] = [];
  const keys: Set<string> = new Set();
  for (const packet of packets)
    for (const row of packet.coverage) {
      const key: string = JSON.stringify([row.check, row.key]);
      if (keys.has(key))
        throw new Error(
          `Two observations of one placed sample answer for the check "${row.check}" of "${row.key}"`,
        );
      keys.add(key);
      coverage.push(row);
    }
  const model: IAutoMovieInspectionDiagnostics.IModel | undefined =
    packets.find(
      (packet: IAutoMovieInspectionDiagnostics): boolean =>
        packet.model !== undefined,
    )?.model;
  return {
    ...first,
    ...(model === undefined ? {} : { model }),
    findings: packets.flatMap(
      (
        packet: IAutoMovieInspectionDiagnostics,
      ): readonly IAutoMovieInspectionDiagnostics.IFinding[] => packet.findings,
    ),
    coverage,
  };
}

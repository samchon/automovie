import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import { describeInspectorFinding } from "./describeInspectorFinding";
import { describeInspectorTime } from "./describeInspectorTime";

/**
 * Show the strongest current finding and any limits on what this sample could
 * check, or null when it has neither.
 *
 * @param packet The findings and coverage of one painted sample.
 * @param fps The subject's frames per second, or null without a rate.
 */
export function describeInspectorDiagnostics(
  packet: IAutoMovieInspectionDiagnostics,
  fps: number | null,
): string | null {
  const strongest: IAutoMovieInspectionDiagnostics.IFinding | undefined =
    packet.findings.find(
      (finding: IAutoMovieInspectionDiagnostics.IFinding): boolean =>
        finding.confidence === "confirmed" && finding.category === "error",
    ) ?? packet.findings[0];
  const unavailable: string[] = [];
  for (const row of packet.coverage)
    if (
      !row.success &&
      (row.type === "deferred" || (row.type === "unsupported" && row.required))
    )
      if (!unavailable.includes(row.reason)) unavailable.push(row.reason);
  const messages: string[] = [];
  if (strongest !== undefined) {
    const status: string =
      strongest.confidence === "candidate" ? "Possible" : "Confirmed";
    messages.push(
      `${status} — ${describeInspectorFinding({ finding: strongest, time: strongest.witness.time ?? packet.time }, fps)}`,
    );
  }
  if (unavailable.length !== 0)
    messages.push(
      `At ${describeInspectorTime(packet.time, fps)}. Inspection incomplete · ${unavailable.join(" · ")}`,
    );
  return messages.length === 0 ? null : messages.join(" · ");
}

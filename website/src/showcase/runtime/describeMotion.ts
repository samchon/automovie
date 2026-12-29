import type { IAutoMovieErrorBase } from "@automovie/interface";

import { describeFindings } from "../../stage/previewFindings";

/** Keep the measured miss and its address beside the player. */
export function describeMotion(findings: readonly IAutoMovieErrorBase[], checks: readonly string[] = []) {
  const report = describeFindings(findings.map((finding) => {
    const { location, value, expected } = finding;
    const { subject, filmTime, point } = location ?? {};
    const witness = [
      subject,
      filmTime === undefined ? undefined : `${filmTime} s`,
      point && `(${point.x}, ${point.y}, ${point.z}) m`,
      typeof value === "number" ? `${value} (expected ${expected})` : undefined,
    ].filter(Boolean).join(", ");
    return witness ? { ...finding, path: `${finding.path} [${witness}]` } : finding;
  }));
  if (!checks.length) return report;
  return {
    summary: report.summary || "Unresolved motion checks",
    text: [report.text, ...checks].filter(Boolean).join("\n"),
  };
}

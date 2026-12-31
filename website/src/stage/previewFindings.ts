import type { IAutoMovieErrorBase, IAutoMovieResult } from "@automovie/interface";

/** Keep each operation's warnings and errors together in the order the preview used them. */
export function previewFindings(...results: IAutoMovieResult<unknown, IAutoMovieErrorBase, unknown>[]) {
  const findings: IAutoMovieErrorBase[] = [];
  for (const result of results) {
    if (result.warnings) findings.push(...result.warnings);
    if (!result.success) findings.push(...result.errors);
  }
  return findings;
}

/** Some operations report a usable error in the warnings of a successful result. */
export function describeFindings(findings: readonly IAutoMovieErrorBase[]) {
  const errors = findings.filter(({ severity }) => severity === "error").length;
  const warnings = findings.length - errors;
  const summary = [
    errors && `${errors} error${errors === 1 ? "" : "s"}`,
    warnings && `${warnings} warning${warnings === 1 ? "" : "s"}`,
  ].filter(Boolean).join(", ");
  const text = findings.map(({ severity, path, reason, fix }) =>
    `${severity} ${path}: ${reason} ${fix}`).join("\n");
  return { summary, text };
}

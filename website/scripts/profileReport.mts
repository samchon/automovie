import assert from "node:assert/strict";
import { appendFileSync, existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";

import type * as ProfileSummary from "../src/motions/profile/profileSummary.mjs";
import type { IProfileRow, IProfileShardDiagnostics } from "../src/motions/profile/profileTypes.mjs";

interface ILoadedProfiles {
  rows: IProfileRow[];
  diagnostics: IProfileShardDiagnostics;
}

function readProfiles(
  directory: string,
  parseProfileLines: typeof ProfileSummary.parseProfileLines,
): ILoadedProfiles {
  if (directory === "-") {
    const parsed: ProfileSummary.IParsedProfileLines = parseProfileLines("stdin", readFileSync(0, "utf8"));
    return {
      rows: parsed.rows,
      diagnostics: {
        files: 1,
        emptyFiles: parsed.rows.length === 0 && parsed.parseErrors.length === 0 ? ["stdin"] : [],
        parseErrors: parsed.parseErrors,
      },
    };
  }
  if (!existsSync(directory)) {
    return {
      rows: [],
      diagnostics: { files: 0, emptyFiles: [], parseErrors: [] },
    };
  }
  const names: string[] = readdirSync(directory)
    .filter((name: string): boolean => name.endsWith(".jsonl"))
    .sort((a: string, b: string): number => a.localeCompare(b));
  const rows: IProfileRow[] = [];
  const emptyFiles: string[] = [];
  const parseErrors: string[] = [];
  for (const name of names) {
    const parsed: ProfileSummary.IParsedProfileLines = parseProfileLines(
      name,
      readFileSync(join(directory, name), "utf8"),
    );
    if (parsed.rows.length === 0 && parsed.parseErrors.length === 0) emptyFiles.push(name);
    rows.push(...parsed.rows);
    parseErrors.push(...parsed.parseErrors);
  }
  return {
    rows,
    diagnostics: { files: names.length, emptyFiles, parseErrors },
  };
}

async function main(): Promise<void> {
  const [mode, input, flag, previous]: string[] = process.argv.slice(2);
  assert(input && (mode === "--tests" || mode === "--profiles"));
  assert(flag === undefined || (mode === "--profiles" && flag === "--previous" && previous));
  // Node strips the sibling's types under its .mts name, as in profile.mts.
  const {
    compareProfiles,
    describeTransitions,
    parseProfileLines,
    summarizeProfiles,
    summarizeTests,
  }: typeof ProfileSummary = await import(
    pathToFileURL(join(dirname(process.argv[1]!), "../src/motions/profile/profileSummary.mts")).href
  );
  let lines: string[];
  if (mode === "--tests") lines = summarizeTests(JSON.parse(readFileSync(input, "utf8")));
  else {
    const current: ILoadedProfiles = readProfiles(input, parseProfileLines);
    const result: ProfileSummary.IProfileSummary = summarizeProfiles(
      current.rows,
      process.env.GITHUB_SHA ?? "local",
      current.diagnostics,
    );
    if (result.status) process.exitCode = result.status;
    lines = result.lines;
    // A missing previous report leaves the comparison out and says so.
    if (previous !== undefined) {
      if (current.rows.length === 0) {
        lines = [...lines, "", "## Changes since the previous report", "", "Current report has no rows to compare."];
      } else {
        const earlier: ILoadedProfiles = existsSync(previous)
          ? readProfiles(previous, parseProfileLines)
          : { rows: [], diagnostics: { files: 0, emptyFiles: [], parseErrors: [] } };
        lines = earlier.rows.length === 0
          ? [
              ...lines,
              "",
              "## Changes since the previous report",
              "",
              earlier.diagnostics.parseErrors.length > 0
                ? "Previous report on this branch could not be parsed."
                : "No previous report on this branch was available.",
            ]
          : [...lines, "", ...describeTransitions(compareProfiles(earlier.rows, current.rows), earlier.rows[0]!.revision)];
      }
    }
  }
  const summary: string = lines.join("\n") + "\n";
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
  console.log(summary);
}

main().catch((error: unknown): void => {
  console.error(error);
  process.exitCode = 1;
});

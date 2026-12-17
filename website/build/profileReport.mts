import assert from "node:assert/strict";
import { appendFileSync, existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";

import type * as ProfileSummary from "./profileSummary.mjs";
import type { IProfileRow } from "./profileTypes.mjs";

function readProfiles(directory: string): IProfileRow[] {
  const files: (string | number)[] = directory === "-" ? [0] :
    readdirSync(directory).filter((name: string): boolean => name.endsWith(".jsonl"))
      .map((name: string): string => join(directory, name));
  const rows: IProfileRow[] = [];
  for (const file of files) {
    for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
      if (line) rows.push(JSON.parse(line));
    }
  }
  return rows;
}

async function main(): Promise<void> {
  const [mode, input, flag, previous]: string[] = process.argv.slice(2);
  assert(input && (mode === "--tests" || mode === "--profiles"));
  assert(flag === undefined || (mode === "--profiles" && flag === "--previous" && previous));
  // Node strips the sibling's types under its .mts name, as in profile.mts.
  const { compareProfiles, describeTransitions, summarizeProfiles, summarizeTests }: typeof ProfileSummary = await import(
    pathToFileURL(join(dirname(process.argv[1]!), "profileSummary.mts")).href
  );
  let lines: string[];
  if (mode === "--tests") lines = summarizeTests(JSON.parse(readFileSync(input, "utf8")));
  else {
    const rows: IProfileRow[] = readProfiles(input);
    const result: ProfileSummary.IProfileSummary = summarizeProfiles(rows, process.env.GITHUB_SHA ?? "local");
    if (result.status) process.exitCode = result.status;
    lines = result.lines;
    // A missing previous report leaves the comparison out and says so.
    if (previous !== undefined) {
      const earlier: IProfileRow[] = existsSync(previous) ? readProfiles(previous) : [];
      lines = earlier.length === 0
        ? [...lines, "", "## Changes since the previous report", "", "No previous report on this branch was available."]
        : [...lines, "", ...describeTransitions(compareProfiles(earlier, rows), earlier[0]!.revision)];
    }
  }
  const summary: string = lines.join("\n") + "\n";
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
  else console.log(summary);
}

main().catch((error: unknown): void => {
  console.error(error);
  process.exitCode = 1;
});

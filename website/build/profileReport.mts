import assert from "node:assert/strict";
import { appendFileSync, readFileSync, readdirSync } from "node:fs";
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
  const [mode, input]: string[] = process.argv.slice(2);
  assert(input && (mode === "--tests" || mode === "--profiles"));
  // Node strips the sibling's types under its .mts name, as in profile.mts.
  const { summarizeProfiles, summarizeTests }: typeof ProfileSummary = await import(
    pathToFileURL(join(dirname(process.argv[1]!), "profileSummary.mts")).href
  );
  let lines: string[];
  if (mode === "--tests") lines = summarizeTests(JSON.parse(readFileSync(input, "utf8")));
  else {
    const result: ProfileSummary.IProfileSummary = summarizeProfiles(readProfiles(input), process.env.GITHUB_SHA ?? "local");
    if (result.status) process.exitCode = result.status;
    lines = result.lines;
  }
  const summary: string = lines.join("\n") + "\n";
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
  else console.log(summary);
}

main().catch((error: unknown): void => {
  console.error(error);
  process.exitCode = 1;
});

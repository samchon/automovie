import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { summarizeProfile } from "./internal/summarizeProfile.ts";

const env = process.env;
const root = env.PROFILE_ROOT!;
const single = env.PROFILE_CASE;
const run = {
  revision: env.REVISION!,
  run: env.GITHUB_SERVER_URL + "/" + env.GITHUB_REPOSITORY + "/actions/runs/" + env.GITHUB_RUN_ID + "/attempts/" + env.GITHUB_RUN_ATTEMPT,
  cases: single ? [single] : JSON.parse(env.PROFILE_CASES!) as string[],
};
mkdirSync(root, { recursive: true });
const { summary, failures, started } = summarizeProfile(run, (file) => {
  const path = join(root, file);
  return existsSync(path) ? readFileSync(path, "utf8") : undefined;
});
if (!single) {
  writeFileSync(join(root, "run.json"), JSON.stringify({ ...run, started }, null, 2));
  writeFileSync(join(root, "summary.md"), summary);
}
appendFileSync(env.GITHUB_STEP_SUMMARY!, summary);
// Keep the phase table near the end of each capture log for readers limited to the tail.
const rows = summary.split("\n");
if (single) {
  const phases = rows.filter((line) => line.startsWith("|"));
  for (const line of rows) if (!line.startsWith("|")) console.log("profile | " + line);
  for (const line of phases) console.log("profile " + line);
} else {
  for (const line of rows) console.log("profile | " + line);
}
if (failures.length) {
  console.error("Incomplete or inconsistent captures. " + failures.join(", "));
  process.exitCode = 1;
}

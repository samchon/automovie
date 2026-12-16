import assert from "node:assert/strict";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

import type * as ProfileRun from "./profileRun.mjs";

/** Emit one JSON line per selected case, even when a previous take blocked. */
async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      list: { type: "boolean" },
      help: { type: "boolean" },
      work: { type: "boolean" },
      explain: { type: "boolean" },
      case: { type: "string", multiple: true },
      shard: { type: "string", default: "0" },
      shards: { type: "string", default: "1" },
      "timeout-ms": { type: "string", default: "120000" },
    },
  });
  if (values.help) {
    console.log([
      "node --experimental-strip-types website/build/profile.mts [options]",
      "  --list                     List available cases without preparing them",
      "  --case scene:mop-the-floor:1  Select a case, repeat for more cases",
      "  --shard N --shards M       Run zero-based shard N out of M",
      "  --timeout-ms N             Deadline per case, default 120000",
      "  --work                     Count work crossing wrapped imports",
      "  --explain                  Report human schedule decisions and refusal links",
      "Combine --work and --explain to correlate both reports.",
      "Diagnostic timings include observer costs. Use neither flag for timing comparisons.",
    ].join("\n"));
    return;
  }
  const shard: number = Number(values.shard);
  const shards: number = Number(values.shards);
  const timeoutMs: number = Number(values["timeout-ms"]);
  assert(Number.isInteger(shard) && Number.isInteger(shards) && shard >= 0 && shard < shards);
  assert(Number.isInteger(timeoutMs) && timeoutMs > 0 && timeoutMs <= 2147483647);
  // Node strips the sibling's types only under its own `.mts` name.
  const folder: string = dirname(process.argv[1]!);
  const { bundleProfileWorker, runProfile }: typeof ProfileRun = await import(
    pathToFileURL(join(folder, "profileRun.mts")).href
  );
  const source: string = await bundleProfileWorker(
    { entryPoints: [join(folder, "profileWorker.ts")] },
    values.work || values.explain ? join(folder, "profileWork.ts") : undefined,
    values.explain ? (values.work ? "both" : "explain") : "work",
  );
  await runProfile(source, { list: values.list, case: values.case, shard, shards, timeoutMs }, console.log);
}

main().catch((error: unknown): void => {
  console.error(String(error));
  process.exitCode = 1;
});

import { appendFileSync, existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { TestRunner, afterAll, beforeEach, type RunnerTask } from "vitest";

import { stageWork } from "./stageWork";

// StepRunner has already opened the file in this worker. Join by the same
// package-relative file, full name and attempt even if Vitest renumbers tests.
const folder = path.join(process.env.UNIT_LEDGER!, "motions");
const file = path.relative(process.cwd(), TestRunner.getCurrentSuite().file.filepath).replaceAll("\\", "/");
const stopped = path.join(folder, "stopped.jsonl");
const attempt = 1 + (existsSync(stopped) ? readFileSync(stopped, "utf8")
  .split("\n").slice(0, -1).filter((line) => JSON.parse(line).file === file).length : 0);
const worker = process.pid;
const output = path.join(folder, "motion-" + worker + ".jsonl");
function start(task: RunnerTask) {
  const names: string[] = [];
  for (let own: RunnerTask | undefined = task; own && own !== own.file; own = own.suite)
    names.unshift(own.name);
  const identity = { file, name: names.join(" > "), id: task.id, worker, attempt };
  return stageWork((row) => appendFileSync(output, JSON.stringify({
    ...identity, at: Date.now(), ...row,
  }, (_, value: unknown) => typeof value === "number" && !Number.isFinite(value) ? String(value) : value) + "\n"));
}

const hooks = start(TestRunner.getCurrentSuite().file);
stageWork.bind(hooks);
beforeEach(({ task, onTestFinished }) => {
  const work = start(task);
  stageWork.bind(work);
  work.mark("entered");
  onTestFinished(() => {
    work.mark("finished", { counts: work.totals(), state: task.result?.state });
    stageWork.bind(hooks);
  });
});
afterAll(() => stageWork.bind());

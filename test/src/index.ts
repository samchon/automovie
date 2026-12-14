import { DynamicExecutor } from "@nestia/e2e";
import chalk from "chalk";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";

/** Run integration E2E scenarios under `test/src/integration` via `@nestia/e2e`. */
async function main(): Promise<void> {
  const include: string[] = [];
  const exclude: string[] = [];
  for (let i: number = 2; i < process.argv.length; ++i) {
    const arg: string = process.argv[i]!;
    if (arg === "--include") {
      while (
        i + 1 < process.argv.length &&
        !process.argv[i + 1]!.startsWith("-")
      )
        include.push(process.argv[++i]!);
    } else if (arg.startsWith("--include=")) {
      include.push(arg.slice("--include=".length));
    } else if (arg === "--exclude") {
      while (
        i + 1 < process.argv.length &&
        !process.argv[i + 1]!.startsWith("-")
      )
        exclude.push(process.argv[++i]!);
    } else if (arg.startsWith("--exclude=")) {
      exclude.push(arg.slice("--exclude=".length));
    }
  }

  const location: string = path.join(__dirname, "integration");
  const extension: string = path.extname(__filename);
  // DynamicExecutor filters filenames, but the CLI selects scenario names.
  const selected: Set<string> = new Set();
  const missing: Map<string, string> = new Map();
  for (const entry of fs.readdirSync(location, {
    recursive: true,
    withFileTypes: true,
  })) {
    if (
      !entry.isFile() ||
      !entry.name.startsWith("test_") ||
      !entry.name.endsWith(extension)
    )
      continue;
    const name: string = entry.name.slice(0, -extension.length);
    if (
      (include.length > 0 &&
        !include.some((term: string): boolean => name.includes(term))) ||
      exclude.some((term: string): boolean => name.includes(term))
    )
      continue;
    selected.add(entry.name);
    missing.set(path.join(entry.parentPath, entry.name), name);
  }
  if (missing.size === 0)
    throw new Error("No integration scenarios matched the selection");

  console.log(`Loading ${missing.size} integration modules`);
  const report: DynamicExecutor.IReport = await DynamicExecutor.validate({
    prefix: "test_",
    location,
    parameters: (name: string): [] => {
      console.log(`Running ${name}`);
      return [];
    },
    extension: extension.slice(1),
    filter: (file: string): boolean => {
      if (!selected.has(file)) return false;
      console.log(`Loading ${file}`);
      return true;
    },
    onComplete: (exec: DynamicExecutor.IExecution): void => {
      // An export in another workflow cannot account for a missing scenario.
      if (missing.get(exec.location) === exec.name) missing.delete(exec.location);
      const elapsed: number =
        new Date(exec.completed_at).getTime() -
        new Date(exec.started_at).getTime();
      const mark: string =
        exec.error === null ? chalk.green("  ✓") : chalk.red("  ✗");
      console.log(`${mark} ${exec.name} ${chalk.gray(`(${elapsed} ms)`)}`);
      if (exec.error !== null) console.error(exec.error);
    },
  });

  if (missing.size > 0)
    throw new Error(
      `Integration scenarios did not execute: ${[...missing.keys()].join(", ")}`,
    );
  const failures: DynamicExecutor.IExecution[] = report.executions.filter(
    (exec: DynamicExecutor.IExecution): boolean => exec.error !== null,
  );
  const passed: number = report.executions.length - failures.length;
  console.log(
    `${passed}/${report.executions.length} passed in ${report.time.toLocaleString()} ms`,
  );
  if (failures.length !== 0) process.exit(1);
  process.exit(0);
}

main().catch((error: unknown): void => {
  console.error(error);
  process.exit(1);
});

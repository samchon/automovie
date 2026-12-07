import chalk from "chalk";
import path from "node:path";
import process from "node:process";

import type { IScenarioEntry } from "./IScenarioEntry";
import type { IScenarioExecutionAssessment } from "./IScenarioExecutionAssessment";
import { profileScenario } from "./profileScenario";
import { assessScenarioExecution } from "./scenarioExecution";

/** Load the selected modules once, then report each selected case and its verdict. */
export async function runScenarioEntries(
  entries: readonly IScenarioEntry[],
  load: (entry: IScenarioEntry) => Promise<unknown>,
): Promise<number> {
  const started: number = Date.now();
  const profiling: boolean = process.env.AUTOMOVIE_TEST_PROFILE === "1";
  console.log("---------------------------------------------------");
  console.log("AutoMovie Test Program");
  console.log("Start", new Date().toLocaleString("en-US"));
  console.log("---------------------------------------------------");

  const cases: { entry: IScenarioEntry; verify: () => unknown }[] = [];
  for (const entry of entries) {
    console.log(`  LOAD ${path.basename(entry.file)}`);
    const module: unknown = await load(entry);
    if (module === null || typeof module !== "object")
      throw new Error(`Scenario module ${entry.file} has no exports.`);
    const exports: [string, unknown][] = Object.entries(module).filter(([name, value]) =>
      name.startsWith("test_") && typeof value === "function",
    );
    if (exports.length !== 1 || exports[0]?.[0] !== entry.id)
      throw new Error(`${entry.file} must export exactly one scenario named ${entry.id}.`);
    cases.push({ entry, verify: exports[0][1] as () => unknown });
  }

  const failures: IScenarioExecutionAssessment[] = [];
  for (const { entry, verify } of cases) {
    const timestamp: string = new Date().toISOString();
    const execution: IScenarioExecutionAssessment["execution"] = {
      name: entry.id,
      error: null,
      started_at: timestamp,
      completed_at: timestamp,
    };
    console.log(`  START ${entry.id}`);
    try {
      if (profiling) await profileScenario(entry.id, verify);
      else await verify();
    } catch (error) {
      execution.error = error instanceof Error ? error : new Error(String(error), { cause: error });
    } finally {
      execution.completed_at = new Date().toISOString();
    }
    const result: IScenarioExecutionAssessment = assessScenarioExecution(
      execution,
    );
    const mark: string = result.passed ? chalk.green("  ✓") : chalk.red("  ✗");
    console.log(`${mark} ${entry.id} ${chalk.gray(`(${result.timingLabel})`)}`);
    if (!result.passed) {
      failures.push(result);
      console.log({ assertion: execution.error, timing: result.timingFailure });
    }
  }

  console.log("---------------------------------------------------");
  const passed: number = entries.length - failures.length;
  console.log(
    `${passed}/${entries.length} passed in ${(Date.now() - started).toLocaleString()} ms`,
  );
  console.log("---------------------------------------------------");
  if (failures.length !== 0) {
    console.log(chalk.red(`\n${failures.length} FAILED:`));
    for (const failure of failures) console.log(chalk.red(`\n▼${failure.execution.name}`));
    return 1;
  }
  console.log(chalk.green("All tests passed."));
  const open: string[] = process.getActiveResourcesInfo().filter(
    (kind) => kind !== "TTYWrap",
  );
  if (open.length !== 0) console.log(chalk.gray(`open handles at the end: ${open.join(", ")}`));
  return 0;
}

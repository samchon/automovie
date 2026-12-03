import { DynamicExecutor } from "@nestia/e2e";
import chalk from "chalk";
import path from "node:path";
import process from "node:process";

import type { IScenarioExecutionAssessment } from "./IScenarioExecutionAssessment";
import { profileScenario } from "./profileScenario";
import { assessScenarioExecution } from "./scenarioExecution";
import { prepareScenarioFilter } from "./scenarioSelection";

/**
 * Run the selected scenarios and exit with their combined verdict.
 *
 * Report a module before loading it and a scenario before invoking it. Report
 * each elapsed time and keep running after an assertion fails. With
 * `AUTOMOVIE_TEST_PROFILE=1`, profile each scenario and print where its time
 * went (`profileScenario`).
 */
async function main(): Promise<void> {
  const profiling: boolean = process.env.AUTOMOVIE_TEST_PROFILE === "1";
  console.log("---------------------------------------------------");
  console.log("AutoMovie Test Program");
  console.log("Start", new Date().toLocaleString("en-US"));
  console.log("---------------------------------------------------");

  const discovery: DynamicExecutor.IProps<[]> = {
    prefix: "test_",
    location: path.join(__dirname, "features"),
    parameters: (): [] => [],
    // The program finds tests with its own extension, so it runs from the
    // sources and from a build of them alike.
    extension: path.extname(__filename).slice(1),
  };
  const selected: (name: string) => boolean = await prepareScenarioFilter(
    process.argv.slice(2),
    (filter: (name: string) => boolean): Promise<DynamicExecutor.IReport> =>
      DynamicExecutor.validate({ ...discovery, filter }),
  );
  const report: DynamicExecutor.IReport = await DynamicExecutor.validate({
    ...discovery,
    filter: (name: string): boolean => {
      if (!selected(name)) return false;
      console.log(`  LOAD ${name}`);
      return true;
    },
    wrapper: async (name, closure, args): Promise<unknown> => {
      console.log(`  START ${name}`);
      return profiling
        ? profileScenario(name, (): unknown => closure(...args))
        : closure(...args);
    },
    onComplete: (exec: DynamicExecutor.IExecution): void => {
      const result: IScenarioExecutionAssessment =
        assessScenarioExecution(exec);
      const mark: string = result.passed
        ? chalk.green("  ✓")
        : chalk.red("  ✗");
      console.log(
        `${mark} ${exec.name} ${chalk.gray(`(${result.timingLabel})`)}`,
      );

      // Completed failures stay readable at once, before the next scenario.
      if (result.passed === false)
        console.log({ assertion: exec.error, timing: result.timingFailure });
    },
  });

  if (report.executions.length === 0)
    throw new Error("The scenario selection matched nothing.");

  const failures: IScenarioExecutionAssessment[] = report.executions
    .map(assessScenarioExecution)
    .filter((result: IScenarioExecutionAssessment): boolean => !result.passed);
  const passed: number = report.executions.length - failures.length;
  console.log("---------------------------------------------------");
  console.log(
    `${passed}/${report.executions.length} passed in ${report.time.toLocaleString()} ms`,
  );

  if (failures.length !== 0) {
    console.log(chalk.red(`\n${failures.length} FAILED:`));
    for (const f of failures) console.log(chalk.red(`\n● ${f.execution.name}`));
    process.exit(1);
  }
  console.log(chalk.green("All tests passed."));

  // A passing run ends its own process: a handle a test leaves open (a
  // timer, a pool, a socket) kept passing runs alive on a shared machine
  // after their result. The handles still open are named so their owner can
  // be traced.
  const open: string[] = process
    .getActiveResourcesInfo()
    .filter((kind: string): boolean => kind !== "TTYWrap");
  if (open.length !== 0)
    console.log(chalk.gray(`open handles at the end: ${open.join(", ")}`));
  process.exit(0);
}

main().catch((error: unknown): void => {
  console.error(error);
  process.exit(1);
});

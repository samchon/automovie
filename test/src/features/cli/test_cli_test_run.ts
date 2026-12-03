import { TestValidator } from "@nestia/e2e";
import { AutoMovieCliTest } from "automovie";
import * as path from "node:path";

import { repositoryRoot } from "../internal/repositoryRoot";

/**
 * `automovie test` runs a production's exported `test_` functions through the
 * production's own module resolution and reports the run's status.
 *
 * Scenarios:
 *
 * 1. A synchronous test that imports a helper by an extensionless relative path
 *    and an asynchronous test both pass, and the run exits 0.
 * 2. A failing test in a nested folder makes the run exit 1, alone or beside
 *    passing files.
 * 3. A selection whose only `test_` export is no function, and a selection
 *    that matches no file, throw.
 */
export async function test_cli_test_run(): Promise<void> {
  const root: string = path.join(
    repositoryRoot(),
    "test",
    "src",
    "fixtures",
    "cli-test-production",
  );

  // 1. Passing tests.
  TestValidator.equals(
    "passing files",
    await AutoMovieCliTest.run(root, ["--include", "passing", "waiting"]),
    0,
  );

  // 2. A failing test.
  TestValidator.equals(
    "failing file",
    await AutoMovieCliTest.run(root, ["--include=failing"]),
    1,
  );
  TestValidator.equals(
    "suite with one failure",
    await AutoMovieCliTest.run(root, ["--exclude=empty"]),
    1,
  );

  // 3. Nothing to run.
  await TestValidator.error(
    "no test function",
    (): Promise<number> => AutoMovieCliTest.run(root, ["--include=empty"]),
  );
  await TestValidator.error(
    "unmatched selection",
    (): Promise<number> => AutoMovieCliTest.run(root, ["--include=missing"]),
  );
}

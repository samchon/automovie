import { AutoMovieCliTest } from "automovie";
import assert from "node:assert/strict";
import path from "node:path";

import { repositoryRoot } from "../../internal/evidence/repositoryRoot";

/**
 * `automovie test` imports a production's test files natively, with the
 * production's own resolution, so only a real Node loader and real files can
 * show it. The fixture production holds a passing file whose helper import is
 * extensionless, an awaited passing file, a nested failing file and a file
 * whose `test_` export is no function.
 */
export async function test_integration_production_test_run_selected_tests(): Promise<void> {
  const root: string = path.join(
    repositoryRoot(),
    "test",
    "src",
    "fixtures",
    "cli-test-production",
  );

  // Passes when every selected test passes and fails when one fails.
  assert.equal(
    await AutoMovieCliTest.run(root, ["--include", "passing", "waiting"]),
    0,
  );
  assert.equal(await AutoMovieCliTest.run(root, ["--include=failing"]), 1);
  assert.equal(await AutoMovieCliTest.run(root, ["--exclude=empty"]), 1);

  // Refuses a selection that holds no test function or matches no file.
  await assert.rejects(
    AutoMovieCliTest.run(root, ["--include=empty"]),
    /exported no test functions/u,
  );
  await assert.rejects(
    AutoMovieCliTest.run(root, ["--include=missing"]),
    /matched no test/u,
  );
}

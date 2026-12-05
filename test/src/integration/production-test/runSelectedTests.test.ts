import { AutoMovieCliTest } from "automovie";
import assert from "node:assert/strict";
import path from "node:path";
import { describe, test } from "node:test";

import { repositoryRoot } from "../../features/internal/repositoryRoot";

/*
 * `automovie test` imports a production's test files natively, with the
 * production's own resolution, so only a real Node loader and real files can
 * show it. The fixture production holds a passing file whose helper import is
 * extensionless, an awaited passing file, a nested failing file and a file
 * whose `test_` export is no function.
 */
void describe("automovie test", () => {
  const root: string = path.join(
    repositoryRoot(),
    "test",
    "src",
    "fixtures",
    "cli-test-production",
  );

  void test("passes when every selected test passes and fails when one fails", async () => {
    assert.equal(
      await AutoMovieCliTest.run(root, ["--include", "passing", "waiting"]),
      0,
    );
    assert.equal(await AutoMovieCliTest.run(root, ["--include=failing"]), 1);
    assert.equal(await AutoMovieCliTest.run(root, ["--exclude=empty"]), 1);
  });

  void test("refuses a selection that holds no test function or matches no file", async () => {
    await assert.rejects(
      AutoMovieCliTest.run(root, ["--include=empty"]),
      /exported no test functions/u,
    );
    await assert.rejects(
      AutoMovieCliTest.run(root, ["--include=missing"]),
      /matched no test/u,
    );
  });
});

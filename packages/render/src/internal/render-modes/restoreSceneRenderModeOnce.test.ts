import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { restoreSceneRenderModeOnce } from "./restoreSceneRenderModeOnce";

describe("restoreSceneRenderModeOnce", (): void => {
  test("runs the restoration on the first call only", (): void => {
    let runs: number = 0;
    const once: () => void = restoreSceneRenderModeOnce((): void => {
      ++runs;
    });
    assert.equal(runs, 0);
    once();
    once();
    once();
    assert.equal(runs, 1);
  });

  test("rethrows the original failure by identity on every later call without retrying", (): void => {
    const cause: Error = new Error("release failed");
    let runs: number = 0;
    const once: () => void = restoreSceneRenderModeOnce((): void => {
      ++runs;
      throw cause;
    });
    for (let call: number = 0; call < 3; ++call)
      assert.throws(
        () => once(),
        (error: unknown): boolean => error === cause,
      );
    assert.equal(runs, 1);
  });

  test("does not start a second attempt when the restoration calls itself", (): void => {
    let runs: number = 0;
    const once: () => void = restoreSceneRenderModeOnce((): void => {
      ++runs;
      once();
    });
    once();
    assert.equal(runs, 1);
  });
});

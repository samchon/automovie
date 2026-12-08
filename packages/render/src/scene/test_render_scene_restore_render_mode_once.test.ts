import { AutoMovieRenderSceneRenderMode } from "@automovie/render";
import { TestValidator } from "@nestia/e2e";

/**
 * `restoreRenderModeOnce` runs a restore on its first call only; a
 * restore that failed throws the same error on every later call.
 *
 * Scenarios:
 *
 * 1. Called twice, a restore runs once.
 * 2. A failing restore runs once and both calls throw its error.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The cases describe repeated restore calls after both success and a thrown cause.
 * @evidence contracts/development/testing.md#behavioral-verification Checks that the restore executes exactly once and subsequent calls preserve the same failure identity.
 * @evidence contracts/development/testing.md#independent-expectations Compares effect counts and the two observed throws with the independently created failure object.
 */
export function test_render_scene_restore_render_mode_once(): void {
  let runs: number = 0;
  const restore: () => void = AutoMovieRenderSceneRenderMode.restoreOnce(
    (): void => {
      runs++;
    },
  );
  restore();
  restore();
  TestValidator.equals("runs once", runs, 1);
  const failure: Error = new Error("restore failed");
  let failing: number = 0;
  const broken: () => void = AutoMovieRenderSceneRenderMode.restoreOnce(
    (): void => {
      failing++;
      throw failure;
    },
  );
  const thrown: unknown[] = [];
  for (let call: number = 0; call < 2; call++)
    try {
      broken();
    } catch (error) {
      thrown.push(error);
    }
  TestValidator.predicate(
    "fails once, rethrows",
    failing === 1 &&
      thrown.length === 2 &&
      thrown.every((error: unknown): boolean => error === failure),
  );
}

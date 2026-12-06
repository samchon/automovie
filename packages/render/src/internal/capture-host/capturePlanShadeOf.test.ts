import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { capturePlanShadeOf } from "./capturePlanShadeOf";

describe("capturePlanShadeOf", (): void => {
  test("reads a shade the inspection core knows", (): void => {
    assert.equal(capturePlanShadeOf("depth"), "depth");
  });

  test("refuses an unknown shade as a capture pass, keeping the cause", (): void => {
    assert.throws(
      (): unknown => capturePlanShadeOf("sepia"),
      (error: unknown): boolean =>
        error instanceof Error &&
        error.message.startsWith('Capture passes "sepia" is not a shade: ') &&
        error.cause instanceof Error,
    );
  });
});

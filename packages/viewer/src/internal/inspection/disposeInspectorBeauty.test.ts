import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit.ts";
import { disposeInspectorBeauty } from "./disposeInspectorBeauty";

describe("disposeInspectorBeauty", (): void => {
  test("releases the response stage, then the indirect stage", (): void => {
    const released: string[] = [];
    disposeInspectorBeauty({
      response: {
        draw: (): void => {},
        dispose: (): void => {
          released.push("response");
        },
      },
      indirect: {
        draw: (): void => {},
        dispose: (): void => {
          released.push("indirect");
        },
      },
    });
    assert.deepEqual(released, ["response", "indirect"]);
  });
});

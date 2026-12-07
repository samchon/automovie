import assert from "node:assert/strict";
import { describe, test } from "vitest";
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

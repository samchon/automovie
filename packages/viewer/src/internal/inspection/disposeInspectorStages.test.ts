import assert from "node:assert/strict";
import { test } from "vitest";

import { disposeInspectorStages } from "./disposeInspectorStages";

test("releases every later stage when the response stage fails to release", (): void => {
  const failure: Error = new Error("response");
  const released: string[] = [];
  assert.throws(
    (): void =>
      disposeInspectorStages({
        response: {
          draw: (): void => {},
          dispose: (): void => {
            released.push("response");
            throw failure;
          },
        },
        indirect: {
          draw: (): void => {},
          dispose: (): void => {
            released.push("indirect");
          },
        },
        shade: {
          draw: (): void => {},
          dispose: (): void => {
            released.push("shade");
          },
        },
      }),
    (error: unknown): boolean => error === failure,
  );
  assert.deepEqual(released, ["response", "indirect", "shade"]);
});

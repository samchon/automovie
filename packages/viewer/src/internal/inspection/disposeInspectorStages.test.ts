import assert from "node:assert/strict";
import { test } from "vitest";

import { disposeInspectorStages } from "./disposeInspectorStages";

test("releases every later stage when the film stages fail to release", (): void => {
  const failure: Error = new Error("film");
  const released: string[] = [];
  assert.throws(
    (): void =>
      disposeInspectorStages({
        film: {
          open: (): never => assert.fail("No picture is opened."),
          dispose: (): void => {
            released.push("film");
            throw failure;
          },
        },
        display: {
          reduce: (): void => {},
          dispose: (): void => {
            released.push("display");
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
  assert.deepEqual(released, ["film", "display", "shade"]);
});

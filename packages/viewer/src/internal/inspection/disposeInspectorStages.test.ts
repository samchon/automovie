import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { disposeInspectorStages } from "./disposeInspectorStages";

test("releases every later stage when the response stage fails to release", (): void => {
  const failure: Error = new Error("response");
  const released: string[] = [];
  assert.throws(
    (): void =>
      disposeInspectorStages({
        lens: new THREE.PerspectiveCamera(),
        response: {
          draw: (): void => {},
          accumulate: (): void => {},
          dispose: (): void => {
            released.push("response");
            throw failure;
          },
        },
        display: {
          draw: (): void => {},
          reduce: (): void => {},
          dispose: (): void => {
            released.push("display");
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
  assert.deepEqual(released, ["response", "display", "indirect", "shade"]);
});

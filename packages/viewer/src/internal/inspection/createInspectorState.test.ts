import type { IAutoMovieViewerInspectorState } from "../../inspector/IAutoMovieViewerInspectorState";

import { createCaptureRequest } from "../../../../../tooling/test-runner/src/support/viewer/createCaptureRequest";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createInspectorState } from "./createInspectorState";

describe("createInspectorState", (): void => {
  test("initializes a requested state", (): void => {
    assert.deepEqual(createInspectorState("at=1&parts=a"), {
      request: createCaptureRequest({ sampling: { kind: "at", seconds: [1] } }, { parts: ["a"] }),
      error: null,
    });
  });

  test("falls back to the default request on a refused address and names the reason", (): void => {
    for (const [refused, reason] of [
      ["colour=1", /Capture key "colour"/],
      ["unknown=1", /Capture key "unknown"/],
      ["shade=clay&shade=faces", /Capture key "shade" is given twice/],
    ] as const) {
      const state: IAutoMovieViewerInspectorState = createInspectorState(refused);
      assert.deepEqual(state.request, createCaptureRequest());
      assert.match(state.error ?? "", reason);
    }
  });
});

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { renderTargetRendererOfGraphics } from "./renderTargetRendererOfGraphics";

describe("renderTargetRendererOfGraphics", (): void => {
  test("returns null when no probe ran", (): void => {
    assert.equal(renderTargetRendererOfGraphics(null), null);
    assert.equal(renderTargetRendererOfGraphics(undefined), null);
  });

  test("renames renderer to device and keeps answered fields verbatim", (): void => {
    assert.deepEqual(
      renderTargetRendererOfGraphics({ api: "webgl2", vendor: " ACME ", renderer: "GPU 9" }),
      { api: "webgl2", vendor: " ACME ", device: "GPU 9" },
    );
  });

  test("writes unknown for each blank or whitespace-only field", (): void => {
    assert.deepEqual(
      renderTargetRendererOfGraphics({ api: "", vendor: " \t", renderer: "\n" }),
      { api: "unknown", vendor: "unknown", device: "unknown" },
    );
  });
});

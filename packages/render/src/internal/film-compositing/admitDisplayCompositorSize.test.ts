import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { admitDisplayCompositorSize } from "./admitDisplayCompositorSize";

describe("admitDisplayCompositorSize", (): void => {
  test("admits a positive extent", (): void => {
    admitDisplayCompositorSize(1, 1);
    admitDisplayCompositorSize(3840, 2160);
  });

  test("refuses a zero or negative dimension", (): void => {
    for (const [width, height] of [[0, 1], [1, 0], [-2, 4]] as const)
      assert.throws(
        () => admitDisplayCompositorSize(width, height),
        /^Error: Display composition requires positive integer drawing-buffer dimensions\.$/,
      );
  });
});

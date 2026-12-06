import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { viewFocusPatterns } from "./viewFocusPatterns";

describe("viewFocusPatterns", (): void => {
  test("lists the pattern of a named view focused by pattern", (): void => {
    assert.deepEqual(
      viewFocusPatterns({
        type: "named",
        name: "porch",
        orthographic: false,
        follow: true,
        focus: { type: "pattern", pattern: "shed/*" },
      }),
      [["focus", "shed/*"]],
    );
  });

  test("lists nothing for flagged, unfocused or film views", (): void => {
    assert.deepEqual(
      viewFocusPatterns({
        type: "named",
        name: "porch",
        orthographic: true,
        follow: false,
        focus: { type: "flagged" },
      }),
      [],
    );
    assert.deepEqual(
      viewFocusPatterns({
        type: "named",
        name: "porch",
        orthographic: false,
        follow: false,
        focus: null,
      }),
      [],
    );
    assert.deepEqual(viewFocusPatterns({ type: "film" }), []);
  });
});

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createTransitionDisplays } from "./createTransitionDisplays";
import type { ITransitionDisplays } from "./ITransitionDisplays";
import { readTransitionDisplaysResidency } from "./readTransitionDisplaysResidency";
import { resizeDisplayCompositor } from "./resizeDisplayCompositor";

describe("readTransitionDisplaysResidency", (): void => {
  test("reports the fade then the dissolve compositor, three copies each at its own extent", (): void => {
    const displays: ITransitionDisplays = createTransitionDisplays();
    resizeDisplayCompositor(displays.dissolve, 640, 360);
    assert.deepEqual(readTransitionDisplaysResidency(displays), [
      { owner: "film-fade", width: 1, height: 1, copies: 3 },
      { owner: "film-dissolve", width: 640, height: 360, copies: 3 },
    ]);
  });
});

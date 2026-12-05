import { AutoMovieRenderSemanticMask } from "@automovie/render";

import { assert, describe, test } from "../../../../test/src/support/unit";

describe("AutoMovieRenderSemanticMask", (): void => {
  test("gives index 0 the hue-zero mask colour through the package entry", (): void => {
    assert.deepEqual(AutoMovieRenderSemanticMask.colorForIndex(0).toArray(), [1, 0, 0]);
  });
});
